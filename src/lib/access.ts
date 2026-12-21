import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  academicYears,
  assignments,
  attachments,
  bullyingReports,
  classStudents,
  classSubjects,
  posts,
  submissions,
} from "@/db/schema";
import type { AuthenticatedUser } from "./auth";
import { hashTrackingCode } from "./report-code";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(candidate: string): boolean {
  return UUID_PATTERN.test(candidate);
}

export async function canStudentAccessClass(
  studentId: string,
  classId: string,
): Promise<boolean> {
  if (!isValidUuid(studentId) || !isValidUuid(classId)) {
    return false;
  }

  const enrollment = await db.query.classStudents.findFirst({
    where: and(
      eq(classStudents.studentId, studentId),
      eq(classStudents.classId, classId),
    ),
  });

  return Boolean(enrollment);
}

export async function canStudentAccessClassSubject(
  studentId: string,
  classSubjectId: string,
): Promise<boolean> {
  if (!isValidUuid(studentId) || !isValidUuid(classSubjectId)) {
    return false;
  }

  const pair = await db.query.classSubjects.findFirst({
    where: eq(classSubjects.id, classSubjectId),
  });

  if (!pair) {
    return false;
  }

  return canStudentAccessClass(studentId, pair.classId);
}

export async function canTeacherManageClassSubject(
  teacherId: string,
  classSubjectId: string,
): Promise<boolean> {
  if (!isValidUuid(teacherId) || !isValidUuid(classSubjectId)) {
    return false;
  }

  const pair = await db.query.classSubjects.findFirst({
    where: and(
      eq(classSubjects.id, classSubjectId),
      eq(classSubjects.teacherId, teacherId),
    ),
  });

  return Boolean(pair);
}

export async function canTeacherManagePost(
  teacherId: string,
  postId: string,
): Promise<boolean> {
  if (!isValidUuid(teacherId) || !isValidUuid(postId)) {
    return false;
  }

  const postRecord = await db.query.posts.findFirst({
    where: eq(posts.id, postId),
    with: {
      classSubject: true,
    },
  });

  if (!postRecord) {
    return false;
  }

  return postRecord.classSubject.teacherId === teacherId;
}

export async function canTeacherManageAssignment(
  teacherId: string,
  assignmentId: string,
): Promise<boolean> {
  if (!isValidUuid(teacherId) || !isValidUuid(assignmentId)) {
    return false;
  }

  const assignmentRecord = await db.query.assignments.findFirst({
    where: eq(assignments.id, assignmentId),
    with: {
      classSubject: true,
    },
  });

  if (!assignmentRecord) {
    return false;
  }

  return assignmentRecord.classSubject.teacherId === teacherId;
}

export function canTeacherViewReportRecord(
  user: AuthenticatedUser,
  report: {
    assignedTeacherId: string | null;
    routedToCounselor: boolean;
    collaborators?: Array<{ teacherId: string }>;
  },
): boolean {
  if (user.role !== "teacher") {
    return false;
  }

  if (report.assignedTeacherId === user.id) {
    return true;
  }

  if (report.collaborators?.some((entry) => entry.teacherId === user.id)) {
    return true;
  }

  return user.isCounselor && report.routedToCounselor;
}

export async function canTeacherAccessReport(
  user: AuthenticatedUser,
  reportId: string,
): Promise<boolean> {
  if (user.role !== "teacher" || !isValidUuid(reportId)) {
    return false;
  }

  const reportRecord = await db.query.bullyingReports.findFirst({
    where: eq(bullyingReports.id, reportId),
    with: { collaborators: true },
  });

  if (!reportRecord) {
    return false;
  }

  return canTeacherViewReportRecord(user, reportRecord);
}

export type AnnouncementAudienceValue =
  | "all"
  | "students"
  | "teachers"
  | "grade_7"
  | "grade_8"
  | "grade_9";

export async function getStudentActiveGradeLevel(
  studentId: string,
): Promise<number | null> {
  if (!isValidUuid(studentId)) {
    return null;
  }

  const activeYear = await db.query.academicYears.findFirst({
    where: eq(academicYears.isActive, true),
  });

  const enrollments = await db.query.classStudents.findMany({
    where: eq(classStudents.studentId, studentId),
    with: {
      schoolClass: true,
    },
  });

  const activeEnrollment = activeYear
    ? enrollments.find(
        (enrollment) => enrollment.schoolClass.academicYearId === activeYear.id,
      )
    : enrollments[0];

  return activeEnrollment?.schoolClass.gradeLevel ?? null;
}

export async function canUserViewAnnouncementAudience(
  user: AuthenticatedUser,
  audience: AnnouncementAudienceValue,
): Promise<boolean> {
  if (user.role === "admin" || audience === "all") {
    return true;
  }

  if (user.role === "teacher") {
    return audience === "teachers";
  }

  if (audience === "students") {
    return true;
  }

  const gradeLevel = await getStudentActiveGradeLevel(user.id);
  if (gradeLevel === null) {
    return false;
  }

  return audience === `grade_${gradeLevel}`;
}

export async function canUserAccessAttachment(
  user: AuthenticatedUser,
  attachmentId: string,
  reportTrackingCode?: string | null,
): Promise<{
  allowed: boolean;
  record: {
    id: string;
    fileName: string;
    storageKey: string;
    mimeType: string;
    fileSize: number;
  } | null;
}> {
  if (!isValidUuid(attachmentId)) {
    return { allowed: false, record: null };
  }

  const attachmentRecord = await db.query.attachments.findFirst({
    where: eq(attachments.id, attachmentId),
    with: {
      post: {
        with: {
          classSubject: true,
        },
      },
      assignment: {
        with: {
          classSubject: true,
        },
      },
      submission: {
        with: {
          assignment: {
            with: {
              classSubject: true,
            },
          },
        },
      },
      report: {
        with: {
          collaborators: true,
        },
      },
      announcement: true,
    },
  });

  if (!attachmentRecord) {
    return { allowed: false, record: null };
  }

  const fileMeta = {
    id: attachmentRecord.id,
    fileName: attachmentRecord.fileName,
    storageKey: attachmentRecord.storageKey,
    mimeType: attachmentRecord.mimeType,
    fileSize: attachmentRecord.fileSize,
  };

  if (attachmentRecord.report) {
    // Admin intentionally cannot view anonymous bullying report evidence to preserve counseling privacy.
    if (user.role === "teacher") {
      const allowed = canTeacherViewReportRecord(user, attachmentRecord.report);

      return { allowed, record: allowed ? fileMeta : null };
    }

    if (user.role === "student" && reportTrackingCode) {
      const matchesCode =
        hashTrackingCode(reportTrackingCode) ===
        attachmentRecord.report.trackingCodeHash;

      return { allowed: matchesCode, record: matchesCode ? fileMeta : null };
    }

    return { allowed: false, record: null };
  }

  if (user.role === "admin" || attachmentRecord.uploadedBy === user.id) {
    return { allowed: true, record: fileMeta };
  }

  if (attachmentRecord.post) {
    const pair = attachmentRecord.post.classSubject;
    const allowed =
      user.role === "teacher"
        ? pair.teacherId === user.id
        : await canStudentAccessClass(user.id, pair.classId);

    return { allowed, record: allowed ? fileMeta : null };
  }

  if (attachmentRecord.assignment) {
    const pair = attachmentRecord.assignment.classSubject;
    const allowed =
      user.role === "teacher"
        ? pair.teacherId === user.id
        : await canStudentAccessClass(user.id, pair.classId);

    return { allowed, record: allowed ? fileMeta : null };
  }

  if (attachmentRecord.announcement) {
    const allowed = await canUserViewAnnouncementAudience(
      user,
      attachmentRecord.announcement.audience,
    );

    return { allowed, record: allowed ? fileMeta : null };
  }

  if (attachmentRecord.submission) {
    const submissionRecord = attachmentRecord.submission;
    const pair = submissionRecord.assignment.classSubject;
    // Students can only download their own submissions and never another classmate's work.
    const allowed =
      user.role === "teacher"
        ? pair.teacherId === user.id
        : submissionRecord.studentId === user.id;

    return { allowed, record: allowed ? fileMeta : null };
  }

  return { allowed: false, record: null };
}

export async function isSubmissionOwnedByStudent(
  studentId: string,
  submissionId: string,
): Promise<boolean> {
  if (!isValidUuid(studentId) || !isValidUuid(submissionId)) {
    return false;
  }

  const submissionRecord = await db.query.submissions.findFirst({
    where: and(
      eq(submissions.id, submissionId),
      eq(submissions.studentId, studentId),
    ),
  });

  return Boolean(submissionRecord);
}
