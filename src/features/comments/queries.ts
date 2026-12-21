import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { assignments, classComments, posts } from "@/db/schema";
import { canStudentAccessClass, isValidUuid } from "@/lib/access";
import type { AuthenticatedUser } from "@/lib/auth";
import type { ClassCommentItem, CommentTarget } from "./types";

export interface AuthorizedCommentContext {
  targetType: "post" | "assignment";
  targetId: string;
  title: string;
  classSubjectId: string;
  classId: string;
  teacherId: string;
}

export async function resolveAuthorizedCommentContext(
  user: AuthenticatedUser,
  target: CommentTarget,
): Promise<AuthorizedCommentContext | null> {
  if (target.postId) {
    if (!isValidUuid(target.postId)) {
      return null;
    }

    const postRecord = await db.query.posts.findFirst({
      where: eq(posts.id, target.postId),
      with: { classSubject: true },
    });

    if (!postRecord) {
      return null;
    }

    const allowed =
      user.role === "teacher"
        ? postRecord.classSubject.teacherId === user.id
        : user.role === "student"
          ? await canStudentAccessClass(user.id, postRecord.classSubject.classId)
          : false;

    if (!allowed) {
      return null;
    }

    return {
      targetType: "post",
      targetId: postRecord.id,
      title: postRecord.title,
      classSubjectId: postRecord.classSubjectId,
      classId: postRecord.classSubject.classId,
      teacherId: postRecord.classSubject.teacherId,
    };
  }

  if (target.assignmentId) {
    if (!isValidUuid(target.assignmentId)) {
      return null;
    }

    const assignmentRecord = await db.query.assignments.findFirst({
      where: eq(assignments.id, target.assignmentId),
      with: { classSubject: true },
    });

    if (!assignmentRecord) {
      return null;
    }

    const allowed =
      user.role === "teacher"
        ? assignmentRecord.classSubject.teacherId === user.id
        : user.role === "student"
          ? await canStudentAccessClass(
              user.id,
              assignmentRecord.classSubject.classId,
            )
          : false;

    if (!allowed) {
      return null;
    }

    return {
      targetType: "assignment",
      targetId: assignmentRecord.id,
      title: assignmentRecord.title,
      classSubjectId: assignmentRecord.classSubjectId,
      classId: assignmentRecord.classSubject.classId,
      teacherId: assignmentRecord.classSubject.teacherId,
    };
  }

  return null;
}

export async function getCommentsForTarget(
  user: AuthenticatedUser,
  target: CommentTarget,
): Promise<ClassCommentItem[] | null> {
  const context = await resolveAuthorizedCommentContext(user, target);
  if (!context) {
    return null;
  }

  const whereClause =
    context.targetType === "post"
      ? eq(classComments.postId, context.targetId)
      : eq(classComments.assignmentId, context.targetId);

  const commentRecords = await db.query.classComments.findMany({
    where: whereClause,
    orderBy: [asc(classComments.seq)],
    with: { author: true },
  });

  return commentRecords.map((record) => ({
    id: record.id,
    seq: record.seq,
    authorId: record.authorId,
    authorName: record.author.fullName,
    authorRole: record.author.role,
    content: record.content,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    isEdited: record.updatedAt.getTime() - record.createdAt.getTime() > 1000,
    canEdit: record.authorId === user.id,
    canDelete:
      record.authorId === user.id || context.teacherId === user.id,
  }));
}
