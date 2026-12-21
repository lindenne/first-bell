"use server";

import { and, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { assignments, attachments, submissions } from "@/db/schema";
import { createAndSendNotifications } from "@/features/notifications/service";
import type { ActionResult } from "@/features/types";
import { canStudentAccessClass } from "@/lib/access";
import { requireRole } from "@/lib/auth";
import { submitAssignmentSchema } from "@/lib/validators";

export async function submitAssignmentAction(input: {
  assignmentId: string;
  answerText: string;
  attachmentIds: string[];
}): Promise<ActionResult> {
  const studentUser = await requireRole("student");
  const parsed = submitAssignmentSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid submission input",
    };
  }

  const { assignmentId, answerText, attachmentIds } = parsed.data;
  if (!answerText && attachmentIds.length === 0) {
    return {
      ok: false,
      error: "Please write an answer or attach a photo/PDF before turning in.",
    };
  }

  const assignmentRecord = await db.query.assignments.findFirst({
    where: eq(assignments.id, assignmentId),
    with: {
      classSubject: true,
    },
  });

  if (!assignmentRecord) {
    return { ok: false, error: "Assignment not found." };
  }

  const isEnrolled = await canStudentAccessClass(
    studentUser.id,
    assignmentRecord.classSubject.classId,
  );

  if (!isEnrolled) {
    return { ok: false, error: "You are not enrolled in this class." };
  }

  const existingSubmission = await db.query.submissions.findFirst({
    where: and(
      eq(submissions.assignmentId, assignmentId),
      eq(submissions.studentId, studentUser.id),
    ),
  });

  // Prevent tampering with answers once a teacher has recorded a grade.
  if (existingSubmission && existingSubmission.score !== null) {
    return {
      ok: false,
      error: "This assignment is already graded and cannot be modified.",
    };
  }

  // Upsert atomically so rapid double clicks never collide on the unique constraint.
  const [savedSubmission] = await db
    .insert(submissions)
    .values({
      assignmentId,
      studentId: studentUser.id,
      answerText: answerText || null,
    })
    .onConflictDoUpdate({
      target: [submissions.assignmentId, submissions.studentId],
      set: {
        answerText: answerText || null,
        submittedAt: new Date(),
      },
    })
    .returning({ id: submissions.id });

  const submissionId = savedSubmission.id;

  if (attachmentIds.length > 0) {
    // Only bind unattached files uploaded by this student so no one can hijack another user's upload.
    await db
      .update(attachments)
      .set({ submissionId })
      .where(
        and(
          inArray(attachments.id, attachmentIds),
          eq(attachments.uploadedBy, studentUser.id),
          isNull(attachments.submissionId),
          isNull(attachments.postId),
          isNull(attachments.assignmentId),
        ),
      );
  }

  await createAndSendNotifications([
    {
      userId: assignmentRecord.classSubject.teacherId,
      type: "submission_received",
      title: `Submission: ${assignmentRecord.title}`,
      body: `${studentUser.fullName} turned in an answer.`,
      href: `/teacher/assignments/${assignmentId}`,
    },
  ]);

  revalidatePath("/student");
  revalidatePath("/student/tasks");
  revalidatePath(`/student/subjects/${assignmentRecord.classSubjectId}`);
  revalidatePath(`/student/assignments/${assignmentId}`);

  return { ok: true };
}
