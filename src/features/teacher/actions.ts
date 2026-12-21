"use server";

import { and, eq, inArray, isNull, max, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  assignments,
  attachments,
  classStudents,
  classSubjects,
  posts,
  submissions,
} from "@/db/schema";
import { createAndSendNotifications } from "@/features/notifications/service";
import type { ActionResult } from "@/features/types";
import {
  canStudentAccessClass,
  canTeacherManageAssignment,
  canTeacherManagePost,
} from "@/lib/access";
import { requireRole } from "@/lib/auth";
import { deleteUnusedFiles, findStorageKeys } from "@/lib/stored-files";
import {
  createAssignmentSchema,
  createPostSchema,
  gradeSubmissionSchema,
  updateAssignmentSchema,
  updatePostSchema,
} from "@/lib/validators";

export async function createPostAction(input: {
  classSubjectIds: string[];
  type: "announcement" | "material";
  title: string;
  content: string;
  videoUrl?: string;
  attachmentIds?: string[];
}): Promise<ActionResult> {
  const teacherUser = await requireRole("teacher");
  const parsed = createPostSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid material input",
    };
  }

  const { classSubjectIds, type, title, content, videoUrl, attachmentIds } =
    parsed.data;

  const ownedPairs = await db.query.classSubjects.findMany({
    where: and(
      inArray(classSubjects.id, classSubjectIds),
      eq(classSubjects.teacherId, teacherUser.id),
    ),
    with: {
      subject: true,
    },
  });

  if (ownedPairs.length !== classSubjectIds.length) {
    return { ok: false, error: "You can only post to classes you teach." };
  }

  const uploadedFiles =
    attachmentIds.length > 0
      ? await db.query.attachments.findMany({
          where: and(
            inArray(attachments.id, attachmentIds),
            eq(attachments.uploadedBy, teacherUser.id),
            isNull(attachments.postId),
            isNull(attachments.assignmentId),
            isNull(attachments.submissionId),
          ),
        })
      : [];

  for (let pairIndex = 0; pairIndex < ownedPairs.length; pairIndex += 1) {
    const pair = ownedPairs[pairIndex];
    const [createdPost] = await db
      .insert(posts)
      .values({
        classSubjectId: pair.id,
        authorId: teacherUser.id,
        type,
        title,
        content,
        videoUrl,
      })
      .returning();

    if (uploadedFiles.length > 0) {
      if (pairIndex === 0) {
        await db
          .update(attachments)
          .set({ postId: createdPost.id })
          .where(
            inArray(
              attachments.id,
              uploadedFiles.map((fileRecord) => fileRecord.id),
            ),
          );
      } else {
        // Each class gets its own row for the same stored file, so posts stay independent.
        await db.insert(attachments).values(
          uploadedFiles.map((fileRecord) => ({
            postId: createdPost.id,
            fileName: fileRecord.fileName,
            storageKey: fileRecord.storageKey,
            mimeType: fileRecord.mimeType,
            fileSize: fileRecord.fileSize,
            uploadedBy: teacherUser.id,
          })),
        );
      }
    }

    const enrolledRows = await db.query.classStudents.findMany({
      where: eq(classStudents.classId, pair.classId),
      with: { student: true },
    });

    await createAndSendNotifications(
      enrolledRows
        .filter((enrollment) => enrollment.student.isActive)
        .map((enrollment) => ({
          userId: enrollment.studentId,
          type: "material_posted" as const,
          title: `${pair.subject.name}: ${title}`,
          body: `${teacherUser.fullName} posted a new ${type}.`,
          href: `/student/subjects/${pair.id}`,
        })),
    );

    revalidatePath(`/teacher/classes/${pair.id}`);
    revalidatePath(`/student/subjects/${pair.id}`);
  }

  revalidatePath("/teacher");
  revalidatePath("/student");

  return { ok: true };
}

export async function updatePostAction(input: {
  postId: string;
  type: "announcement" | "material";
  title: string;
  content: string;
  videoUrl?: string;
  attachmentIds?: string[];
}): Promise<ActionResult> {
  const teacherUser = await requireRole("teacher");
  const parsed = updatePostSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid post update",
    };
  }

  const { postId, type, title, content, videoUrl, attachmentIds } = parsed.data;
  const canManage = await canTeacherManagePost(teacherUser.id, postId);

  if (!canManage) {
    return { ok: false, error: "Not authorized to edit this post." };
  }

  const [updatedPost] = await db
    .update(posts)
    .set({ type, title, content, videoUrl })
    .where(eq(posts.id, postId))
    .returning();

  if (attachmentIds.length > 0 && updatedPost) {
    await db
      .update(attachments)
      .set({ postId: updatedPost.id })
      .where(
        and(
          inArray(attachments.id, attachmentIds),
          eq(attachments.uploadedBy, teacherUser.id),
          isNull(attachments.postId),
          isNull(attachments.assignmentId),
          isNull(attachments.submissionId),
        ),
      );
  }

  if (updatedPost) {
    revalidatePath(`/teacher/classes/${updatedPost.classSubjectId}`);
    revalidatePath(`/student/subjects/${updatedPost.classSubjectId}`);
  }

  return { ok: true };
}

export async function deletePostAction(postId: string): Promise<ActionResult> {
  const teacherUser = await requireRole("teacher");
  const canManage = await canTeacherManagePost(teacherUser.id, postId);

  if (!canManage) {
    return { ok: false, error: "Not authorized to delete this post." };
  }

  const storageKeys = await findStorageKeys(eq(attachments.postId, postId));

  const [deletedPost] = await db
    .delete(posts)
    .where(eq(posts.id, postId))
    .returning();

  await deleteUnusedFiles(storageKeys);

  if (deletedPost) {
    revalidatePath(`/teacher/classes/${deletedPost.classSubjectId}`);
    revalidatePath(`/student/subjects/${deletedPost.classSubjectId}`);
  }

  return { ok: true };
}

export async function createAssignmentAction(input: {
  classSubjectIds: string[];
  title: string;
  description: string;
  videoUrl?: string;
  attachmentIds?: string[];
  dueAt?: string;
  maxScore: number;
}): Promise<ActionResult> {
  const teacherUser = await requireRole("teacher");
  const parsed = createAssignmentSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid assignment input",
    };
  }

  const {
    classSubjectIds,
    title,
    description,
    videoUrl,
    attachmentIds,
    dueAt,
    maxScore,
  } = parsed.data;

  const ownedPairs = await db.query.classSubjects.findMany({
    where: and(
      inArray(classSubjects.id, classSubjectIds),
      eq(classSubjects.teacherId, teacherUser.id),
    ),
    with: {
      subject: true,
    },
  });

  if (ownedPairs.length !== classSubjectIds.length) {
    return {
      ok: false,
      error: "You can only create assignments for classes you teach.",
    };
  }

  const uploadedFiles =
    attachmentIds.length > 0
      ? await db.query.attachments.findMany({
          where: and(
            inArray(attachments.id, attachmentIds),
            eq(attachments.uploadedBy, teacherUser.id),
            isNull(attachments.postId),
            isNull(attachments.assignmentId),
            isNull(attachments.submissionId),
          ),
        })
      : [];

  for (let pairIndex = 0; pairIndex < ownedPairs.length; pairIndex += 1) {
    const pair = ownedPairs[pairIndex];
    const [createdAssignment] = await db
      .insert(assignments)
      .values({
        classSubjectId: pair.id,
        authorId: teacherUser.id,
        title,
        description,
        videoUrl,
        dueAt,
        maxScore,
      })
      .returning();

    if (uploadedFiles.length > 0) {
      if (pairIndex === 0) {
        await db
          .update(attachments)
          .set({ assignmentId: createdAssignment.id })
          .where(
            inArray(
              attachments.id,
              uploadedFiles.map((fileRecord) => fileRecord.id),
            ),
          );
      } else {
        await db.insert(attachments).values(
          uploadedFiles.map((fileRecord) => ({
            assignmentId: createdAssignment.id,
            fileName: fileRecord.fileName,
            storageKey: fileRecord.storageKey,
            mimeType: fileRecord.mimeType,
            fileSize: fileRecord.fileSize,
            uploadedBy: teacherUser.id,
          })),
        );
      }
    }

    const enrolledRows = await db.query.classStudents.findMany({
      where: eq(classStudents.classId, pair.classId),
      with: { student: true },
    });

    await createAndSendNotifications(
      enrolledRows
        .filter((enrollment) => enrollment.student.isActive)
        .map((enrollment) => ({
          userId: enrollment.studentId,
          type: "assignment_posted" as const,
          title: `New assignment: ${title}`,
          body: `${pair.subject.name} · ${teacherUser.fullName}`,
          href: `/student/assignments/${createdAssignment.id}`,
        })),
    );

    revalidatePath(`/teacher/classes/${pair.id}`);
    revalidatePath(`/student/subjects/${pair.id}`);
  }

  revalidatePath("/teacher");
  revalidatePath("/student");
  revalidatePath("/student/tasks");

  return { ok: true };
}

async function getHighestScore(assignmentId: string): Promise<number | null> {
  const [result] = await db
    .select({ highestScore: max(submissions.score) })
    .from(submissions)
    .where(eq(submissions.assignmentId, assignmentId));

  return result?.highestScore ?? null;
}

export async function updateAssignmentAction(input: {
  assignmentId: string;
  title: string;
  description: string;
  videoUrl?: string;
  attachmentIds?: string[];
  dueAt?: string;
  maxScore: number;
}): Promise<ActionResult> {
  const teacherUser = await requireRole("teacher");
  const parsed = updateAssignmentSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid assignment update",
    };
  }

  const {
    assignmentId,
    title,
    description,
    videoUrl,
    attachmentIds,
    dueAt,
    maxScore,
  } = parsed.data;

  const canManage = await canTeacherManageAssignment(
    teacherUser.id,
    assignmentId,
  );

  if (!canManage) {
    return { ok: false, error: "Not authorized to edit this assignment." };
  }

  // Averages are a share of the maximum, so a score may never end up above it.
  const highestScore = await getHighestScore(assignmentId);

  if (highestScore !== null && maxScore < highestScore) {
    return {
      ok: false,
      error: `A student already has ${highestScore}, so the max score cannot be lower.`,
    };
  }

  const [updatedAssignment] = await db
    .update(assignments)
    .set({ title, description, videoUrl, dueAt, maxScore })
    .where(eq(assignments.id, assignmentId))
    .returning();

  if (attachmentIds.length > 0 && updatedAssignment) {
    await db
      .update(attachments)
      .set({ assignmentId: updatedAssignment.id })
      .where(
        and(
          inArray(attachments.id, attachmentIds),
          eq(attachments.uploadedBy, teacherUser.id),
          isNull(attachments.postId),
          isNull(attachments.assignmentId),
          isNull(attachments.submissionId),
        ),
      );
  }

  if (updatedAssignment) {
    revalidatePath(`/teacher/assignments/${assignmentId}`);
    revalidatePath(`/teacher/classes/${updatedAssignment.classSubjectId}`);
    revalidatePath(`/student/assignments/${assignmentId}`);
    revalidatePath(`/student/subjects/${updatedAssignment.classSubjectId}`);
    revalidatePath("/student/tasks");
  }

  return { ok: true };
}

export async function deleteAssignmentAction(
  assignmentId: string,
): Promise<ActionResult & { classSubjectId?: string }> {
  const teacherUser = await requireRole("teacher");
  const canManage = await canTeacherManageAssignment(
    teacherUser.id,
    assignmentId,
  );

  if (!canManage) {
    return { ok: false, error: "Not authorized to delete this assignment." };
  }

  // Student answers go with the assignment, so their files have to go too.
  const storageKeys = await findStorageKeys(
    or(
      eq(attachments.assignmentId, assignmentId),
      inArray(
        attachments.submissionId,
        db
          .select({ id: submissions.id })
          .from(submissions)
          .where(eq(submissions.assignmentId, assignmentId)),
      ),
    ),
  );

  const [deletedAssignment] = await db
    .delete(assignments)
    .where(eq(assignments.id, assignmentId))
    .returning();

  await deleteUnusedFiles(storageKeys);

  if (deletedAssignment) {
    revalidatePath(`/teacher/classes/${deletedAssignment.classSubjectId}`);
    revalidatePath("/teacher");
    revalidatePath(`/student/subjects/${deletedAssignment.classSubjectId}`);
    revalidatePath("/student");
    revalidatePath("/student/tasks");
  }

  return { ok: true, classSubjectId: deletedAssignment?.classSubjectId };
}

export async function gradeSubmissionAction(input: {
  assignmentId: string;
  studentId: string;
  score: number;
  feedback?: string;
}): Promise<ActionResult> {
  const teacherUser = await requireRole("teacher");
  const parsed = gradeSubmissionSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid grade input",
    };
  }

  const { assignmentId, studentId, score, feedback } = parsed.data;
  const assignmentRecord = await db.query.assignments.findFirst({
    where: eq(assignments.id, assignmentId),
    with: {
      classSubject: true,
    },
  });

  if (
    !assignmentRecord ||
    assignmentRecord.classSubject.teacherId !== teacherUser.id
  ) {
    return { ok: false, error: "Not authorized to grade this assignment." };
  }

  if (score > assignmentRecord.maxScore) {
    return {
      ok: false,
      error: `Score cannot exceed max score (${assignmentRecord.maxScore}).`,
    };
  }

  const isEnrolled = await canStudentAccessClass(
    studentId,
    assignmentRecord.classSubject.classId,
  );

  if (!isEnrolled) {
    return { ok: false, error: "Student is not enrolled in this class." };
  }

  const existingSubmission = await db.query.submissions.findFirst({
    where: and(
      eq(submissions.assignmentId, assignmentId),
      eq(submissions.studentId, studentId),
    ),
  });

  if (existingSubmission) {
    await db
      .update(submissions)
      .set({
        score,
        feedback: feedback || null,
        gradedAt: new Date(),
        gradedBy: teacherUser.id,
      })
      .where(eq(submissions.id, existingSubmission.id));
  } else {
    await db.insert(submissions).values({
      assignmentId,
      studentId,
      score,
      feedback: feedback || null,
      gradedAt: new Date(),
      gradedBy: teacherUser.id,
    });
  }

  await createAndSendNotifications([
    {
      userId: studentId,
      type: "assignment_graded",
      title: `Graded: ${assignmentRecord.title}`,
      body: `Score: ${score}/${assignmentRecord.maxScore}${feedback ? ` · ${feedback}` : ""}`,
      href: `/student/assignments/${assignmentId}`,
    },
  ]);

  revalidatePath(`/teacher/assignments/${assignmentId}`);
  revalidatePath(`/teacher/classes/${assignmentRecord.classSubjectId}`);
  revalidatePath("/teacher");
  revalidatePath(`/student/assignments/${assignmentId}`);
  revalidatePath("/student/tasks");

  return { ok: true };
}
