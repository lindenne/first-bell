import { and, eq, isNull, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { examAttempts } from "@/db/schema";
import { createAndSendNotifications } from "@/features/notifications/service";
import { isValidUuid } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { recordExamViolationSchema } from "@/lib/validators";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: examId } = await context.params;
  if (!isValidUuid(examId)) {
    return NextResponse.json({ error: "Invalid exam ID." }, { status: 400 });
  }

  const rawBody = await request.json().catch(() => ({}));
  const parsed = recordExamViolationSchema.safeParse(rawBody);
  const reason = parsed.success ? parsed.data.reason : "Switched tab or app";

  const attempt = await db.query.examAttempts.findFirst({
    where: and(
      eq(examAttempts.examId, examId),
      eq(examAttempts.studentId, currentUser.id),
    ),
    with: {
      exam: {
        with: { classSubject: true },
      },
    },
  });

  if (!attempt || attempt.submittedAt) {
    return NextResponse.json({ ok: true, isLocked: false });
  }

  // Immediately lock the student's active attempt and increment violation counter atomically.
  const [updated] = await db
    .update(examAttempts)
    .set({
      isLocked: true,
      lockedAt: new Date(),
      violationCount: sql`${examAttempts.violationCount} + 1`,
      lastViolationReason: reason,
      updatedAt: new Date(),
    })
    .where(
      and(eq(examAttempts.id, attempt.id), isNull(examAttempts.submittedAt)),
    )
    .returning({
      isLocked: examAttempts.isLocked,
      violationCount: examAttempts.violationCount,
    });

  if (updated) {
    await createAndSendNotifications([
      {
        userId: attempt.exam.classSubject.teacherId,
        type: "exam_locked",
        title: `Exam locked: ${currentUser.fullName}`,
        body: `${attempt.exam.title} · ${reason} (#${updated.violationCount})`,
        href: `/teacher/exams/${examId}`,
        dedupeKey: `exam_locked:${attempt.id}:${updated.violationCount}`,
      },
    ]);
  }

  return NextResponse.json({
    ok: true,
    isLocked: updated?.isLocked ?? true,
    violationCount: updated?.violationCount ?? attempt.violationCount + 1,
    reason,
  });
}
