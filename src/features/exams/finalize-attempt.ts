import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { examAnswers, examAttempts } from "@/db/schema";
import { computePercentageScore } from "@/lib/exam-helpers";

export async function finalizeExamAttemptInDb(attemptId: string): Promise<{
  alreadySubmitted: boolean;
  score: number | null;
  gradingStatus: "pending_review" | "graded";
}> {
  return db.transaction(async (transaction) => {
    const attempt = await transaction.query.examAttempts.findFirst({
      where: eq(examAttempts.id, attemptId),
      with: {
        exam: {
          with: {
            questions: true,
          },
        },
        answers: true,
      },
    });

    if (!attempt) {
      return { alreadySubmitted: true, score: null, gradingStatus: "graded" };
    }

    if (attempt.submittedAt) {
      return {
        alreadySubmitted: true,
        score: attempt.score,
        gradingStatus:
          attempt.gradingStatus === "graded" ? "graded" : "pending_review",
      };
    }

    const answerByQuestionId = new Map(
      attempt.answers.map((answer) => [answer.questionId, answer]),
    );

    let maxPoints = 0;
    let earnedPoints = 0;
    let hasEssayQuestions = false;

    for (const question of attempt.exam.questions) {
      maxPoints += question.points;

      if (question.type === "essay") {
        hasEssayQuestions = true;
        continue;
      }

      const studentAnswer = answerByQuestionId.get(question.id);
      const isCorrect =
        Boolean(studentAnswer?.selectedOption) &&
        studentAnswer?.selectedOption === question.correctOption;
      const questionAwarded = isCorrect ? question.points : 0;
      earnedPoints += questionAwarded;

      if (studentAnswer) {
        await transaction
          .update(examAnswers)
          .set({ awardedPoints: questionAwarded })
          .where(eq(examAnswers.id, studentAnswer.id));
      }
    }

    const gradingStatus = hasEssayQuestions ? "pending_review" : "graded";
    const finalScore = hasEssayQuestions
      ? null
      : computePercentageScore(earnedPoints, maxPoints);

    // Atomic conditional update guarantees simultaneous submit clicks grade exactly once.
    const claimed = await transaction
      .update(examAttempts)
      .set({
        submittedAt: new Date(),
        isLocked: false,
        gradingStatus,
        earnedPoints,
        maxPoints,
        score: finalScore,
        updatedAt: new Date(),
      })
      .where(
        and(eq(examAttempts.id, attempt.id), isNull(examAttempts.submittedAt)),
      )
      .returning({ id: examAttempts.id });

    return {
      alreadySubmitted: claimed.length === 0,
      score: finalScore,
      gradingStatus,
    };
  });
}
