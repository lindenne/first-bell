"use server";

import { and, asc, eq, inArray, isNull, notLike } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  attachments,
  bullyingReports,
  reportCollaborators,
  reportMessages,
  users,
} from "@/db/schema";
import { createAndSendNotifications } from "@/features/notifications/service";
import type { ActionResult } from "@/features/types";
import { canTeacherAccessReport, isValidUuid } from "@/lib/access";
import { requireRole } from "@/lib/auth";
import {
  reportLookupRateLimiter,
  reportSubmissionRateLimiter,
} from "@/lib/rate-limit";
import {
  generateTrackingCode,
  hashTrackingCode,
  normalizeTrackingCode,
} from "@/lib/report-code";
import { getAnonymousFileName } from "@/lib/storage";
import { deleteUnusedFiles } from "@/lib/stored-files";
import {
  addReportCollaboratorSchema,
  reportTrackingCodeSchema,
  staffReportReplySchema,
  studentReportReplySchema,
  submitBullyingReportSchema,
  updateReportStatusSchema,
} from "@/lib/validators";
import type {
  LookupReportActionResult,
  SubmitReportActionResult,
} from "./types";

async function hasNonPhoto(attachmentIds: string[]): Promise<boolean> {
  const document = await db.query.attachments.findFirst({
    where: and(
      inArray(attachments.id, attachmentIds),
      notLike(attachments.mimeType, "image/%"),
    ),
    columns: { id: true },
  });

  return Boolean(document);
}

function matchUnusedUploads(studentId: string, attachmentIds: string[]) {
  return and(
    inArray(attachments.id, attachmentIds),
    eq(attachments.uploadedBy, studentId),
    isNull(attachments.postId),
    isNull(attachments.assignmentId),
    isNull(attachments.submissionId),
    isNull(attachments.reportId),
    isNull(attachments.announcementId),
  );
}

async function discardUnusedUploads(
  studentId: string,
  attachmentIds: string[],
) {
  const removedFiles = await db
    .delete(attachments)
    .where(matchUnusedUploads(studentId, attachmentIds.filter(isValidUuid)))
    .returning({ storageKey: attachments.storageKey });

  await deleteUnusedFiles(removedFiles.map((file) => file.storageKey));
}

/** Moves uploaded files to a report and drops the uploader and the original file names. */
async function attachAnonymousEvidence(
  reportId: string,
  studentId: string,
  attachmentIds: string[],
) {
  const isUnusedUpload = matchUnusedUploads(studentId, attachmentIds);

  const evidenceFiles = await db.query.attachments.findMany({
    where: isUnusedUpload,
    columns: { id: true, storageKey: true },
    orderBy: [asc(attachments.createdAt)],
  });

  await Promise.all(
    evidenceFiles.map((file, fileIndex) =>
      db
        .update(attachments)
        .set({
          reportId,
          uploadedBy: null,
          fileName: getAnonymousFileName(file.storageKey, fileIndex + 1),
        })
        .where(and(eq(attachments.id, file.id), isUnusedUpload)),
    ),
  );
}

interface SubmitReportInput {
  category: "physical" | "verbal" | "cyber" | "exclusion" | "other";
  location: string;
  incidentDate?: string;
  description: string;
  trustedTeacherId?: string;
  attachmentIds: string[];
  honestyConfirmed: boolean;
}

export async function submitBullyingReportAction(
  input: SubmitReportInput,
): Promise<SubmitReportActionResult> {
  const studentUser = await requireRole("student");
  const result = await createAnonymousReport(studentUser.id, input);

  // A refused upload still names the student, and sending it again would link them to the report.
  if (!result.ok) {
    await discardUnusedUploads(studentUser.id, input.attachmentIds);
  }

  return result;
}

async function createAnonymousReport(
  studentId: string,
  input: SubmitReportInput,
): Promise<SubmitReportActionResult> {
  const cooldownState = reportSubmissionRateLimiter.checkBlocked(studentId);

  if (cooldownState.isBlocked) {
    return {
      ok: false,
      reason: "limit",
      error:
        "You have reached the daily report limit (2 per 24 hours). Please use your tracking code to add follow-up details to an existing report.",
    };
  }

  const parsed = submitBullyingReportSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please complete all fields.",
    };
  }

  const {
    category,
    location,
    incidentDate,
    description,
    trustedTeacherId,
    attachmentIds,
  } = parsed.data;

  if (trustedTeacherId) {
    const teacherRecord = await db.query.users.findFirst({
      where: and(
        eq(users.id, trustedTeacherId),
        eq(users.role, "teacher"),
        eq(users.isActive, true),
      ),
    });

    if (!teacherRecord) {
      return { ok: false, error: "Selected teacher is not available." };
    }
  }

  // Documents can carry the writer's name inside, which would reveal the student.
  if (await hasNonPhoto(attachmentIds)) {
    return { ok: false, error: "Reports accept only photos and screenshots." };
  }

  const trackingCode = generateTrackingCode();
  const trackingCodeHash = hashTrackingCode(trackingCode);
  const routedToCounselor = !trustedTeacherId;

  // Store zero student identity columns so not even database admins can identify the reporter.
  const [createdReport] = await db
    .insert(bullyingReports)
    .values({
      trackingCodeHash,
      category,
      location,
      incidentDate,
      description,
      assignedTeacherId: trustedTeacherId,
      routedToCounselor,
    })
    .returning();

  if (attachmentIds.length > 0) {
    await attachAnonymousEvidence(
      createdReport.id,
      studentId,
      attachmentIds,
    );
  }

  const recipientIds: string[] = [];
  if (trustedTeacherId) {
    recipientIds.push(trustedTeacherId);
  } else {
    const activeCounselors = await db.query.users.findMany({
      where: and(
        eq(users.role, "teacher"),
        eq(users.isCounselor, true),
        eq(users.isActive, true),
      ),
      columns: { id: true },
    });
    for (const counselor of activeCounselors) {
      recipientIds.push(counselor.id);
    }
  }

  // Notify only the authorized recipient without including any student metadata.
  await createAndSendNotifications(
    recipientIds.map((recipientId) => ({
      userId: recipientId,
      type: "report_received" as const,
      title: "New anonymous bullying report",
      body: `Location: ${location}`,
      href: `/teacher/reports/${createdReport.id}`,
    })),
  );

  reportSubmissionRateLimiter.recordFailure(studentId);
  revalidatePath("/teacher/reports");

  return { ok: true, trackingCode };
}

export async function lookupReportByCodeAction(input: {
  trackingCode: string;
}): Promise<LookupReportActionResult> {
  const studentUser = await requireRole("student");
  const limitState = reportLookupRateLimiter.checkBlocked(studentUser.id);

  if (limitState.isBlocked) {
    return {
      ok: false,
      reason: "limit",
      error: `Too many lookup attempts. Please wait ${limitState.retryAfterSeconds} seconds.`,
    };
  }

  const parsed = reportTrackingCodeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid tracking code.",
    };
  }

  const normalizedCode = normalizeTrackingCode(parsed.data.trackingCode);
  const codeHash = hashTrackingCode(normalizedCode);

  const reportRecord = await db.query.bullyingReports.findFirst({
    where: eq(bullyingReports.trackingCodeHash, codeHash),
    with: {
      assignedTeacher: true,
      attachments: true,
      messages: {
        where: eq(reportMessages.isInternalNote, false),
        orderBy: [asc(reportMessages.createdAt)],
      },
    },
  });

  if (!reportRecord) {
    reportLookupRateLimiter.recordFailure(studentUser.id);

    return { ok: false, error: "Report not found. Check your tracking code." };
  }

  const recipientLabel =
    reportRecord.assignedTeacher && !reportRecord.routedToCounselor
      ? reportRecord.assignedTeacher.fullName
      : reportRecord.assignedTeacher && reportRecord.routedToCounselor
        ? `${reportRecord.assignedTeacher.fullName} & Guru BK`
        : "Guru BK";

  return {
    ok: true,
    report: {
      id: reportRecord.id,
      category: reportRecord.category,
      location: reportRecord.location,
      incidentDate: reportRecord.incidentDate,
      description: reportRecord.description,
      status: reportRecord.status,
      recipientLabel,
      createdAt: reportRecord.createdAt,
      attachments: reportRecord.attachments.map((fileRecord) => ({
        id: fileRecord.id,
        fileName: fileRecord.fileName,
        mimeType: fileRecord.mimeType,
        fileSize: fileRecord.fileSize,
      })),
      messages: reportRecord.messages.map((messageRecord) => ({
        id: messageRecord.id,
        senderRole: messageRecord.senderRole,
        senderLabel: messageRecord.senderLabel,
        message: messageRecord.message,
        isInternalNote: false,
        createdAt: messageRecord.createdAt,
      })),
    },
  };
}

export async function sendStudentReportReplyAction(input: {
  trackingCode: string;
  message: string;
}): Promise<ActionResult> {
  const studentUser = await requireRole("student");
  // Replies share the lookup limit, or guessing a tracking code here would be free.
  const limitState = reportLookupRateLimiter.checkBlocked(studentUser.id);

  if (limitState.isBlocked) {
    return {
      ok: false,
      error: `Too many lookup attempts. Please wait ${limitState.retryAfterSeconds} seconds.`,
    };
  }

  const parsed = studentReportReplySchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid follow-up message.",
    };
  }

  const codeHash = hashTrackingCode(parsed.data.trackingCode);
  const reportRecord = await db.query.bullyingReports.findFirst({
    where: eq(bullyingReports.trackingCodeHash, codeHash),
    with: { collaborators: true },
  });

  if (!reportRecord) {
    reportLookupRateLimiter.recordFailure(studentUser.id);

    return { ok: false, error: "Report not found." };
  }

  await db.insert(reportMessages).values({
    reportId: reportRecord.id,
    senderRole: "student",
    senderLabel: "Anonymous Student",
    message: parsed.data.message,
    isInternalNote: false,
  });

  const recipientSet = new Set<string>();
  if (reportRecord.assignedTeacherId) {
    recipientSet.add(reportRecord.assignedTeacherId);
  }
  for (const collaborator of reportRecord.collaborators) {
    recipientSet.add(collaborator.teacherId);
  }
  if (reportRecord.routedToCounselor) {
    const activeCounselors = await db.query.users.findMany({
      where: and(
        eq(users.role, "teacher"),
        eq(users.isCounselor, true),
        eq(users.isActive, true),
      ),
      columns: { id: true },
    });
    for (const counselor of activeCounselors) {
      recipientSet.add(counselor.id);
    }
  }

  await createAndSendNotifications(
    Array.from(recipientSet).map((recipientId) => ({
      userId: recipientId,
      type: "report_followup" as const,
      title: "New anonymous report follow-up",
      body: `Location: ${reportRecord.location}`,
      href: `/teacher/reports/${reportRecord.id}`,
    })),
  );

  revalidatePath(`/teacher/reports/${reportRecord.id}`);
  revalidatePath("/teacher/reports");

  return { ok: true };
}

export async function updateReportStatusAction(input: {
  reportId: string;
  status: "new" | "in_review" | "resolved" | "dismissed";
}): Promise<ActionResult> {
  const teacherUser = await requireRole("teacher");
  const parsed = updateReportStatusSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Invalid status value." };
  }

  const hasAccess = await canTeacherAccessReport(
    teacherUser,
    parsed.data.reportId,
  );

  if (!hasAccess) {
    return { ok: false, error: "Not authorized to update this report." };
  }

  await db
    .update(bullyingReports)
    .set({ status: parsed.data.status })
    .where(eq(bullyingReports.id, parsed.data.reportId));

  revalidatePath("/teacher/reports");
  revalidatePath(`/teacher/reports/${parsed.data.reportId}`);

  return { ok: true };
}

export async function sendStaffReportReplyAction(input: {
  reportId: string;
  message: string;
  isInternalNote: boolean;
}): Promise<ActionResult> {
  const teacherUser = await requireRole("teacher");
  const parsed = staffReportReplySchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid reply message.",
    };
  }

  const hasAccess = await canTeacherAccessReport(
    teacherUser,
    parsed.data.reportId,
  );

  if (!hasAccess) {
    return { ok: false, error: "Not authorized to reply to this report." };
  }

  const senderLabel = teacherUser.isCounselor
    ? `${teacherUser.fullName}`
    : teacherUser.fullName;

  await db.insert(reportMessages).values({
    reportId: parsed.data.reportId,
    senderRole: "staff",
    senderLabel,
    message: parsed.data.message,
    isInternalNote: parsed.data.isInternalNote,
  });

  revalidatePath(`/teacher/reports/${parsed.data.reportId}`);
  revalidatePath("/teacher/reports");

  return { ok: true };
}

export async function escalateReportToCounselorAction(
  reportId: string,
): Promise<ActionResult> {
  const teacherUser = await requireRole("teacher");
  const hasAccess = await canTeacherAccessReport(teacherUser, reportId);

  if (!hasAccess) {
    return { ok: false, error: "Not authorized to escalate this report." };
  }

  await db
    .update(bullyingReports)
    .set({ routedToCounselor: true, status: "in_review" })
    .where(eq(bullyingReports.id, reportId));

  await db.insert(reportMessages).values({
    reportId,
    senderRole: "staff",
    senderLabel: teacherUser.fullName,
    message: "Escalated this report to School Counselor (Guru BK).",
    isInternalNote: true,
  });

  const activeCounselors = await db.query.users.findMany({
    where: and(
      eq(users.role, "teacher"),
      eq(users.isCounselor, true),
      eq(users.isActive, true),
    ),
    columns: { id: true },
  });

  await createAndSendNotifications(
    activeCounselors
      .filter((counselor) => counselor.id !== teacherUser.id)
      .map((counselor) => ({
        userId: counselor.id,
        type: "report_escalated" as const,
        title: "Report escalated to Guru BK",
        body: `${teacherUser.fullName} shared a bullying report for counselor follow-up.`,
        href: `/teacher/reports/${reportId}`,
      })),
  );

  revalidatePath("/teacher/reports");
  revalidatePath(`/teacher/reports/${reportId}`);

  return { ok: true };
}

export async function addReportCollaboratorAction(input: {
  reportId: string;
  teacherId: string;
}): Promise<ActionResult> {
  const teacherUser = await requireRole("teacher");
  const parsed = addReportCollaboratorSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Select a valid teacher." };
  }

  const { reportId, teacherId } = parsed.data;
  const hasAccess = await canTeacherAccessReport(teacherUser, reportId);

  if (!hasAccess) {
    return { ok: false, error: "Not authorized to manage this report." };
  }

  const targetTeacher = await db.query.users.findFirst({
    where: and(
      eq(users.id, teacherId),
      eq(users.role, "teacher"),
      eq(users.isActive, true),
    ),
  });

  if (!targetTeacher) {
    return { ok: false, error: "Selected teacher is not available." };
  }

  const existingReport = await db.query.bullyingReports.findFirst({
    where: eq(bullyingReports.id, reportId),
  });

  if (!existingReport) {
    return { ok: false, error: "Report not found." };
  }

  await db
    .insert(reportCollaborators)
    .values({
      reportId,
      teacherId: targetTeacher.id,
      addedBy: teacherUser.id,
    })
    .onConflictDoNothing();

  const shouldUpdateReport =
    existingReport.status === "new" ||
    (targetTeacher.isCounselor && !existingReport.routedToCounselor);

  if (shouldUpdateReport) {
    await db
      .update(bullyingReports)
      .set({
        status: existingReport.status === "new" ? "in_review" : existingReport.status,
        routedToCounselor:
          existingReport.routedToCounselor || targetTeacher.isCounselor,
      })
      .where(eq(bullyingReports.id, reportId));
  }

  await db.insert(reportMessages).values({
    reportId,
    senderRole: "staff",
    senderLabel: teacherUser.fullName,
    message: `Added ${targetTeacher.fullName} to this report.`,
    isInternalNote: true,
  });

  if (targetTeacher.id !== teacherUser.id) {
    await createAndSendNotifications([
      {
        userId: targetTeacher.id,
        type: "report_escalated",
        title: "Added to an anonymous bullying report",
        body:
          `${teacherUser.fullName} invited you to collaborate on a confidential ` +
          `report (${existingReport.location}).`,
        href: `/teacher/reports/${reportId}`,
        dedupeKey: `report_collab:${reportId}:${targetTeacher.id}`,
      },
    ]);
  }

  revalidatePath("/teacher/reports");
  revalidatePath(`/teacher/reports/${reportId}`);

  return { ok: true };
}
