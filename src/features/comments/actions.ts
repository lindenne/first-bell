"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { classComments } from "@/db/schema";
import { createAndSendNotifications } from "@/features/notifications/service";
import type { ActionResult } from "@/features/types";
import { isValidUuid } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { commentRateLimiter } from "@/lib/rate-limit";
import {
  createClassCommentSchema,
  updateClassCommentSchema,
} from "@/lib/validators";
import { resolveAuthorizedCommentContext } from "./queries";

function revalidateCommentTarget(
  targetType: "post" | "assignment",
  targetId: string,
  classSubjectId: string,
) {
  if (targetType === "assignment") {
    revalidatePath(`/student/assignments/${targetId}`);
    revalidatePath(`/teacher/assignments/${targetId}`);
  } else {
    revalidatePath(`/student/subjects/${classSubjectId}`);
    revalidatePath(`/teacher/classes/${classSubjectId}`);
  }
}

export async function createClassCommentAction(input: {
  postId?: string;
  assignmentId?: string;
  content: string;
}): Promise<ActionResult> {
  const currentUser = await requireUser();
  const limitState = commentRateLimiter.checkBlocked(currentUser.id);

  if (limitState.isBlocked) {
    return {
      ok: false,
      error: `Too many messages. Please wait ${limitState.retryAfterSeconds} seconds.`,
    };
  }

  const parsed = createClassCommentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid comment.",
    };
  }

  const target = parsed.data.postId
    ? { postId: parsed.data.postId }
    : { assignmentId: parsed.data.assignmentId! };

  const context = await resolveAuthorizedCommentContext(currentUser, target);
  if (!context) {
    return { ok: false, error: "Not authorized to comment here." };
  }

  // Append only insert with monotonic seq keeps simultaneous student messages conflict free.
  await db.insert(classComments).values({
    postId: context.targetType === "post" ? context.targetId : null,
    assignmentId:
      context.targetType === "assignment" ? context.targetId : null,
    authorId: currentUser.id,
    content: parsed.data.content,
  });

  commentRateLimiter.recordFailure(currentUser.id);

  const previewBody =
    parsed.data.content.length > 120
      ? `${parsed.data.content.slice(0, 117)}...`
      : parsed.data.content;

  if (currentUser.role === "student" && context.teacherId !== currentUser.id) {
    const teacherHref =
      context.targetType === "assignment"
        ? `/teacher/assignments/${context.targetId}`
        : `/teacher/classes/${context.classSubjectId}`;

    await createAndSendNotifications([
      {
        userId: context.teacherId,
        type: "comment_received",
        title: `Comment on ${context.title}`,
        body: `${currentUser.fullName}: ${previewBody}`,
        href: teacherHref,
      },
    ]);
  } else if (currentUser.role === "teacher") {
    // Notify only students who participated in this thread to avoid spamming the entire class.
    const whereClause =
      context.targetType === "post"
        ? eq(classComments.postId, context.targetId)
        : eq(classComments.assignmentId, context.targetId);

    const priorComments = await db.query.classComments.findMany({
      where: whereClause,
      with: { author: true },
    });

    const participantStudentIds = new Set<string>();
    for (const commentRecord of priorComments) {
      if (
        commentRecord.authorId !== currentUser.id &&
        commentRecord.author.role === "student" &&
        commentRecord.author.isActive
      ) {
        participantStudentIds.add(commentRecord.authorId);
      }
    }

    const studentHref =
      context.targetType === "assignment"
        ? `/student/assignments/${context.targetId}`
        : `/student/subjects/${context.classSubjectId}`;

    await createAndSendNotifications(
      Array.from(participantStudentIds).map((studentId) => ({
        userId: studentId,
        type: "comment_received" as const,
        title: `${currentUser.fullName} replied`,
        body: `${context.title}: ${previewBody}`,
        href: studentHref,
      })),
    );
  }

  revalidateCommentTarget(
    context.targetType,
    context.targetId,
    context.classSubjectId,
  );

  return { ok: true };
}

export async function updateClassCommentAction(input: {
  commentId: string;
  content: string;
}): Promise<ActionResult> {
  const currentUser = await requireUser();
  const parsed = updateClassCommentSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid comment update.",
    };
  }

  const existingComment = await db.query.classComments.findFirst({
    where: eq(classComments.id, parsed.data.commentId),
    with: {
      post: true,
      assignment: true,
    },
  });

  if (!existingComment || existingComment.authorId !== currentUser.id) {
    return { ok: false, error: "Not authorized to edit this comment." };
  }

  await db
    .update(classComments)
    .set({
      content: parsed.data.content,
      updatedAt: new Date(),
    })
    .where(eq(classComments.id, existingComment.id));

  if (existingComment.assignment) {
    revalidateCommentTarget(
      "assignment",
      existingComment.assignment.id,
      existingComment.assignment.classSubjectId,
    );
  } else if (existingComment.post) {
    revalidateCommentTarget(
      "post",
      existingComment.post.id,
      existingComment.post.classSubjectId,
    );
  }

  return { ok: true };
}

export async function deleteClassCommentAction(
  commentId: string,
): Promise<ActionResult> {
  const currentUser = await requireUser();
  if (!isValidUuid(commentId)) {
    return { ok: false, error: "Invalid comment ID." };
  }

  const existingComment = await db.query.classComments.findFirst({
    where: eq(classComments.id, commentId),
    with: {
      post: {
        with: { classSubject: true },
      },
      assignment: {
        with: { classSubject: true },
      },
    },
  });

  if (!existingComment) {
    return { ok: false, error: "Comment not found." };
  }

  const classTeacherId =
    existingComment.assignment?.classSubject.teacherId ??
    existingComment.post?.classSubject.teacherId ??
    null;

  const canDelete =
    existingComment.authorId === currentUser.id ||
    (currentUser.role === "teacher" && classTeacherId === currentUser.id);

  if (!canDelete) {
    return { ok: false, error: "Not authorized to delete this comment." };
  }

  await db.delete(classComments).where(eq(classComments.id, commentId));

  if (existingComment.assignment) {
    revalidateCommentTarget(
      "assignment",
      existingComment.assignment.id,
      existingComment.assignment.classSubjectId,
    );
  } else if (existingComment.post) {
    revalidateCommentTarget(
      "post",
      existingComment.post.id,
      existingComment.post.classSubjectId,
    );
  }

  return { ok: true };
}
