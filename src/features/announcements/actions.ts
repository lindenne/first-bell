"use server";

import { and, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  academicYears,
  attachments,
  classes,
  classStudents,
  schoolAnnouncements,
  users,
} from "@/db/schema";
import { createAndSendNotifications } from "@/features/notifications/service";
import type { ActionResult } from "@/features/types";
import { isValidUuid } from "@/lib/access";
import { requireRole } from "@/lib/auth";
import { deleteUnusedFiles, findStorageKeys } from "@/lib/stored-files";
import {
  createSchoolAnnouncementSchema,
  updateSchoolAnnouncementSchema,
} from "@/lib/validators";
import type { AnnouncementAudience } from "./types";

async function resolveBroadcastRecipients(
  audience: AnnouncementAudience,
): Promise<Array<{ userId: string; href: string }>> {
  if (audience === "teachers") {
    const activeTeachers = await db.query.users.findMany({
      where: and(eq(users.role, "teacher"), eq(users.isActive, true)),
      columns: { id: true },
    });

    return activeTeachers.map((teacherRecord) => ({
      userId: teacherRecord.id,
      href: "/teacher",
    }));
  }

  if (audience === "students") {
    const activeStudents = await db.query.users.findMany({
      where: and(eq(users.role, "student"), eq(users.isActive, true)),
      columns: { id: true },
    });

    return activeStudents.map((studentRecord) => ({
      userId: studentRecord.id,
      href: "/student",
    }));
  }

  if (audience === "all") {
    const activeMembers = await db.query.users.findMany({
      where: and(
        inArray(users.role, ["student", "teacher"]),
        eq(users.isActive, true),
      ),
      columns: { id: true, role: true },
    });

    return activeMembers.map((memberRecord) => ({
      userId: memberRecord.id,
      href: memberRecord.role === "teacher" ? "/teacher" : "/student",
    }));
  }

  const targetGrade = Number(audience.replace("grade_", ""));
  const activeYear = await db.query.academicYears.findFirst({
    where: eq(academicYears.isActive, true),
  });

  if (!activeYear) {
    return [];
  }

  const gradeClasses = await db.query.classes.findMany({
    where: and(
      eq(classes.academicYearId, activeYear.id),
      eq(classes.gradeLevel, targetGrade),
    ),
    columns: { id: true },
  });

  if (gradeClasses.length === 0) {
    return [];
  }

  const enrollments = await db.query.classStudents.findMany({
    where: inArray(
      classStudents.classId,
      gradeClasses.map((classRecord) => classRecord.id),
    ),
    with: {
      student: true,
    },
  });

  const uniqueStudentIds = new Set<string>();
  for (const enrollment of enrollments) {
    if (enrollment.student.isActive) {
      uniqueStudentIds.add(enrollment.studentId);
    }
  }

  return Array.from(uniqueStudentIds).map((studentId) => ({
    userId: studentId,
    href: "/student",
  }));
}

function revalidateAnnouncementPaths() {
  revalidatePath("/admin");
  revalidatePath("/admin/announcements");
  revalidatePath("/student");
  revalidatePath("/teacher");
}

export async function createSchoolAnnouncementAction(input: {
  audience: AnnouncementAudience;
  title: string;
  content: string;
  isPinned: boolean;
  attachmentIds: string[];
}): Promise<ActionResult> {
  const adminUser = await requireRole("admin");
  const parsed = createSchoolAnnouncementSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid announcement input.",
    };
  }

  const { audience, title, content, isPinned, attachmentIds } = parsed.data;

  const [createdAnnouncement] = await db
    .insert(schoolAnnouncements)
    .values({
      authorId: adminUser.id,
      audience,
      title,
      content,
      isPinned,
    })
    .returning();

  if (attachmentIds.length > 0) {
    await db
      .update(attachments)
      .set({ announcementId: createdAnnouncement.id })
      .where(
        and(
          inArray(attachments.id, attachmentIds),
          eq(attachments.uploadedBy, adminUser.id),
          isNull(attachments.postId),
          isNull(attachments.assignmentId),
          isNull(attachments.submissionId),
          isNull(attachments.reportId),
          isNull(attachments.announcementId),
        ),
      );
  }

  const recipients = await resolveBroadcastRecipients(audience);
  const previewBody =
    content.length > 140 ? `${content.slice(0, 137)}...` : content;

  await createAndSendNotifications(
    recipients.map((recipient) => ({
      userId: recipient.userId,
      type: "school_announcement" as const,
      title,
      body: previewBody,
      href: recipient.href,
    })),
  );

  revalidateAnnouncementPaths();

  return { ok: true };
}

export async function updateSchoolAnnouncementAction(input: {
  announcementId: string;
  audience: AnnouncementAudience;
  title: string;
  content: string;
  isPinned: boolean;
  attachmentIds: string[];
  removedAttachmentIds: string[];
}): Promise<ActionResult> {
  const adminUser = await requireRole("admin");
  const parsed = updateSchoolAnnouncementSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid announcement update.",
    };
  }

  const {
    announcementId,
    audience,
    title,
    content,
    isPinned,
    attachmentIds,
    removedAttachmentIds,
  } = parsed.data;

  const [updatedAnnouncement] = await db
    .update(schoolAnnouncements)
    .set({
      audience,
      title,
      content,
      isPinned,
      updatedAt: new Date(),
    })
    .where(eq(schoolAnnouncements.id, announcementId))
    .returning();

  if (!updatedAnnouncement) {
    return { ok: false, error: "Announcement not found." };
  }

  if (removedAttachmentIds.length > 0) {
    const removedFiles = await db
      .delete(attachments)
      .where(
        and(
          inArray(attachments.id, removedAttachmentIds),
          eq(attachments.announcementId, updatedAnnouncement.id),
        ),
      )
      .returning({ storageKey: attachments.storageKey });

    await deleteUnusedFiles(removedFiles.map((file) => file.storageKey));
  }

  if (attachmentIds.length > 0) {
    await db
      .update(attachments)
      .set({ announcementId: updatedAnnouncement.id })
      .where(
        and(
          inArray(attachments.id, attachmentIds),
          eq(attachments.uploadedBy, adminUser.id),
          isNull(attachments.postId),
          isNull(attachments.assignmentId),
          isNull(attachments.submissionId),
          isNull(attachments.reportId),
          isNull(attachments.announcementId),
        ),
      );
  }

  revalidateAnnouncementPaths();

  return { ok: true };
}

export async function togglePinSchoolAnnouncementAction(
  announcementId: string,
): Promise<ActionResult> {
  await requireRole("admin");

  if (!isValidUuid(announcementId)) {
    return { ok: false, error: "Invalid announcement ID." };
  }

  const existing = await db.query.schoolAnnouncements.findFirst({
    where: eq(schoolAnnouncements.id, announcementId),
  });

  if (!existing) {
    return { ok: false, error: "Announcement not found." };
  }

  await db
    .update(schoolAnnouncements)
    .set({
      isPinned: !existing.isPinned,
      updatedAt: new Date(),
    })
    .where(eq(schoolAnnouncements.id, announcementId));

  revalidateAnnouncementPaths();

  return { ok: true };
}

export async function deleteSchoolAnnouncementAction(
  announcementId: string,
): Promise<ActionResult> {
  await requireRole("admin");

  if (!isValidUuid(announcementId)) {
    return { ok: false, error: "Invalid announcement ID." };
  }

  const storageKeys = await findStorageKeys(
    eq(attachments.announcementId, announcementId),
  );

  await db
    .delete(schoolAnnouncements)
    .where(eq(schoolAnnouncements.id, announcementId));

  await deleteUnusedFiles(storageKeys);

  revalidateAnnouncementPaths();

  return { ok: true };
}
