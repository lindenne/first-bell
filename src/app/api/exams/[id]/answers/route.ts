import { and, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { examAnswers, examAttempts, examQuestions } from "@/db/schema";
import { isValidUuid } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { saveExamAnswersBatchSchema } from "@/lib/validators";

const SERVER_GRACE_WINDOW_MS = 15_000;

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

  const rawBody = await request.json().catch(() => null);
  const parsed = saveExamAnswersBatchSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid answer payload." },
      { status: 400 },
    );
  }

  const attempt = await db.query.examAttempts.findFirst({
    where: and(
      eq(examAttempts.examId, examId),
      eq(examAttempts.studentId, currentUser.id),
    ),
  });

  if (!attempt || attempt.submittedAt) {
    return NextResponse.json(
      { error: "Exam attempt is already closed.", submitted: true },
      { status: 409 },
    );
  }

  if (attempt.isLocked) {
    return NextResponse.json(
      { error: "Exam is locked.", isLocked: true },
      { status: 423 },
    );
  }

  if (Date.now() > attempt.expiresAt.getTime() + SERVER_GRACE_WINDOW_MS) {
    return NextResponse.json(
      { error: "Exam time has expired.", expired: true },
      { status: 409 },
    );
  }

  const validQuestions = await db.query.examQuestions.findMany({
    where: eq(examQuestions.examId, examId),
    columns: { id: true, type: true },
  });
  const questionTypeById = new Map(
    validQuestions.map((question) => [question.id, question.type]),
  );

  const savedAt = new Date();
  const rowByQuestion = new Map<string, typeof examAnswers.$inferInsert>();

  for (const answerItem of parsed.data.answers) {
    const questionType = questionTypeById.get(answerItem.questionId);
    if (!questionType) {
      continue;
    }

    rowByQuestion.set(answerItem.questionId, {
      attemptId: attempt.id,
      questionId: answerItem.questionId,
      selectedOption:
        questionType === "multiple_choice"
          ? (answerItem.selectedOption ?? null)
          : null,
      essayText: questionType === "essay" ? (answerItem.essayText ?? "") : null,
      updatedAt: savedAt,
    });
  }

  if (rowByQuestion.size > 0) {
    // Upserts per question, so quick taps never overwrite answers to other questions.
    await db
      .insert(examAnswers)
      .values(Array.from(rowByQuestion.values()))
      .onConflictDoUpdate({
        target: [examAnswers.attemptId, examAnswers.questionId],
        set: {
          selectedOption: sql`excluded.selected_option`,
          essayText: sql`excluded.essay_text`,
          updatedAt: savedAt,
        },
      });
  }

  return NextResponse.json({ ok: true, savedAt: savedAt.toISOString() });
}
