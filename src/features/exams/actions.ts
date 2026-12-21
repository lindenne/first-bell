"use server";

import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  classSubjects,
  examAnswers,
  examAttempts,
  examQuestions,
  exams,
} from "@/db/schema";
import { createAndSendNotifications } from "@/features/notifications/service";
import type { ActionResult } from "@/features/types";
import { canStudentAccessClass, isValidUuid } from "@/lib/access";
import { requireRole } from "@/lib/auth";
import {
  computePercentageScore,
  deterministicShuffle,
} from "@/lib/exam-helpers";
import {
  createExamSchema,
  gradeExamEssaysSchema,
  saveExamQuestionSchema,
  updateExamSchema,
} from "@/lib/validators";
import type { ExamOptionLetter, ExamQuestionType } from "./types";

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

export async function createExamAction(input: {
  classSubjectIds: string[];
  title: string;
  description?: string;
  durationMinutes: number;
  startsAt?: string;
  endsAt?: string;
  shuffleQuestions?: boolean;
  showScoreImmediately?: boolean;
}): Promise<ActionResult & { examId?: string }> {
  const teacher = await requireRole("teacher");
  const parsed = createExamSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid exam details.",
    };
  }

  const ownedPairs = await db.query.classSubjects.findMany({
    where: and(
      inArray(classSubjects.id, parsed.data.classSubjectIds),
      eq(classSubjects.teacherId, teacher.id),
    ),
  });

  if (ownedPairs.length !== parsed.data.classSubjectIds.length) {
    return { ok: false, error: "Not authorized for all selected classes." };
  }

  const createdExams = await db
    .insert(exams)
    .values(
      ownedPairs.map((pair) => ({
        classSubjectId: pair.id,
        authorId: teacher.id,
        title: parsed.data.title,
        description: parsed.data.description,
        durationMinutes: parsed.data.durationMinutes,
        startsAt: parsed.data.startsAt,
        endsAt: parsed.data.endsAt,
        shuffleQuestions: parsed.data.shuffleQuestions,
        showScoreImmediately: parsed.data.showScoreImmediately,
        isPublished: false,
      })),
    )
    .returning({ id: exams.id, classSubjectId: exams.classSubjectId });

  for (const pair of ownedPairs) {
    revalidatePath(`/teacher/classes/${pair.id}`);
  }

  return { ok: true, examId: createdExams[0]?.id };
}

export async function updateExamAction(input: {
  examId: string;
  title: string;
  description?: string;
  durationMinutes: number;
  startsAt?: string;
  endsAt?: string;
  shuffleQuestions: boolean;
  showScoreImmediately: boolean;
  isPublished: boolean;
}): Promise<ActionResult> {
  const teacher = await requireRole("teacher");
  const parsed = updateExamSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid exam settings.",
    };
  }

  const existingExam = await db.query.exams.findFirst({
    where: eq(exams.id, parsed.data.examId),
    with: {
      classSubject: {
        with: {
          subject: true,
          schoolClass: {
            with: {
              students: { with: { student: true } },
            },
          },
        },
      },
      questions: { columns: { id: true } },
    },
  });

  if (!existingExam || existingExam.classSubject.teacherId !== teacher.id) {
    return { ok: false, error: "Not authorized to update this exam." };
  }

  if (parsed.data.isPublished && existingExam.questions.length === 0) {
    return {
      ok: false,
      error: "Add at least one question before publishing this exam.",
    };
  }

  const wasPublished = existingExam.isPublished;

  await db
    .update(exams)
    .set({
      title: parsed.data.title,
      description: parsed.data.description,
      durationMinutes: parsed.data.durationMinutes,
      startsAt: parsed.data.startsAt,
      endsAt: parsed.data.endsAt,
      shuffleQuestions: parsed.data.shuffleQuestions,
      showScoreImmediately: parsed.data.showScoreImmediately,
      isPublished: parsed.data.isPublished,
      updatedAt: new Date(),
    })
    .where(eq(exams.id, existingExam.id));

  if (!wasPublished && parsed.data.isPublished) {
    const activeStudents = existingExam.classSubject.schoolClass.students
      .map((enrollment) => enrollment.student)
      .filter((student) => student.isActive);

    await createAndSendNotifications(
      activeStudents.map((student) => ({
        userId: student.id,
        type: "exam_published" as const,
        title: `New exam: ${parsed.data.title}`,
        body: `${existingExam.classSubject.subject.name} · ${parsed.data.durationMinutes} minutes`,
        href: `/student/exams/${existingExam.id}`,
        dedupeKey: `exam_published:${existingExam.id}:${student.id}`,
      })),
    );
  }

  revalidatePath(`/teacher/exams/${existingExam.id}`);
  revalidatePath(`/teacher/classes/${existingExam.classSubjectId}`);
  revalidatePath(`/student/subjects/${existingExam.classSubjectId}`);
  revalidatePath("/student/tasks");
  revalidatePath("/student");

  return { ok: true };
}

export async function deleteExamAction(examId: string): Promise<ActionResult> {
  const teacher = await requireRole("teacher");
  if (!isValidUuid(examId)) {
    return { ok: false, error: "Invalid exam ID." };
  }

  const existingExam = await db.query.exams.findFirst({
    where: eq(exams.id, examId),
    with: { classSubject: true },
  });

  if (!existingExam || existingExam.classSubject.teacherId !== teacher.id) {
    return { ok: false, error: "Not authorized to delete this exam." };
  }

  await db.delete(exams).where(eq(exams.id, examId));

  revalidatePath(`/teacher/classes/${existingExam.classSubjectId}`);
  revalidatePath(`/student/subjects/${existingExam.classSubjectId}`);
  revalidatePath("/student/tasks");
  revalidatePath("/student");

  return { ok: true };
}

export async function saveExamQuestionAction(input: {
  examId: string;
  questionId?: string;
  type: ExamQuestionType;
  prompt: string;
  optionA?: string;
  optionB?: string;
  optionC?: string;
  optionD?: string;
  correctOption?: ExamOptionLetter | null;
  points: number;
}): Promise<ActionResult> {
  const teacher = await requireRole("teacher");
  const parsed = saveExamQuestionSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid question data.",
    };
  }

  const existingExam = await db.query.exams.findFirst({
    where: eq(exams.id, parsed.data.examId),
    with: {
      classSubject: true,
      questions: { columns: { id: true, orderIndex: true } },
    },
  });

  if (!existingExam || existingExam.classSubject.teacherId !== teacher.id) {
    return { ok: false, error: "Not authorized to edit this exam." };
  }

  const isEssay = parsed.data.type === "essay";

  if (parsed.data.questionId) {
    await db
      .update(examQuestions)
      .set({
        type: parsed.data.type,
        prompt: parsed.data.prompt,
        optionA: isEssay ? null : parsed.data.optionA,
        optionB: isEssay ? null : parsed.data.optionB,
        optionC: isEssay ? null : parsed.data.optionC,
        optionD: isEssay ? null : parsed.data.optionD,
        correctOption: isEssay ? null : (parsed.data.correctOption ?? null),
        points: parsed.data.points,
      })
      .where(
        and(
          eq(examQuestions.id, parsed.data.questionId),
          eq(examQuestions.examId, existingExam.id),
        ),
      );
  } else {
    const nextOrder =
      existingExam.questions.reduce(
        (maxIndex, question) => Math.max(maxIndex, question.orderIndex),
        -1,
      ) + 1;

    await db.insert(examQuestions).values({
      examId: existingExam.id,
      orderIndex: nextOrder,
      type: parsed.data.type,
      prompt: parsed.data.prompt,
      optionA: isEssay ? null : parsed.data.optionA,
      optionB: isEssay ? null : parsed.data.optionB,
      optionC: isEssay ? null : parsed.data.optionC,
      optionD: isEssay ? null : parsed.data.optionD,
      correctOption: isEssay ? null : (parsed.data.correctOption ?? null),
      points: parsed.data.points,
    });
  }

  revalidatePath(`/teacher/exams/${existingExam.id}`);
  revalidatePath(`/teacher/classes/${existingExam.classSubjectId}`);

  return { ok: true };
}

export async function deleteExamQuestionAction(
  examId: string,
  questionId: string,
): Promise<ActionResult> {
  const teacher = await requireRole("teacher");
  if (!isValidUuid(examId) || !isValidUuid(questionId)) {
    return { ok: false, error: "Invalid question ID." };
  }

  const existingExam = await db.query.exams.findFirst({
    where: eq(exams.id, examId),
    with: { classSubject: true },
  });

  if (!existingExam || existingExam.classSubject.teacherId !== teacher.id) {
    return { ok: false, error: "Not authorized to edit this exam." };
  }

  await db
    .delete(examQuestions)
    .where(
      and(eq(examQuestions.id, questionId), eq(examQuestions.examId, examId)),
    );

  revalidatePath(`/teacher/exams/${examId}`);
  revalidatePath(`/teacher/classes/${existingExam.classSubjectId}`);

  return { ok: true };
}

export async function startStudentExamAction(
  examId: string,
): Promise<ActionResult> {
  const student = await requireRole("student");
  if (!isValidUuid(examId)) {
    return { ok: false, error: "Invalid exam." };
  }

  const examRecord = await db.query.exams.findFirst({
    where: and(eq(exams.id, examId), eq(exams.isPublished, true)),
    with: {
      classSubject: true,
      questions: {
        orderBy: [asc(examQuestions.orderIndex), asc(examQuestions.createdAt)],
      },
    },
  });

  if (!examRecord || examRecord.questions.length === 0) {
    return { ok: false, error: "Exam is not available." };
  }

  const allowed = await canStudentAccessClass(
    student.id,
    examRecord.classSubject.classId,
  );
  if (!allowed) {
    return { ok: false, error: "Not enrolled in this class." };
  }

  const now = new Date();
  if (examRecord.startsAt && now < examRecord.startsAt) {
    return { ok: false, error: "This exam has not started yet." };
  }

  if (examRecord.endsAt && now > examRecord.endsAt) {
    return { ok: false, error: "This exam window has already closed." };
  }

  const orderedQuestions = examRecord.shuffleQuestions
    ? deterministicShuffle(
        examRecord.questions,
        `${examRecord.id}:${student.id}`,
        (question) => question.id,
      )
    : examRecord.questions;

  const durationMs = examRecord.durationMinutes * 60 * 1000;
  const durationDeadline = new Date(now.getTime() + durationMs);
  const expiresAt =
    examRecord.endsAt && examRecord.endsAt < durationDeadline
      ? examRecord.endsAt
      : durationDeadline;

  // Idempotent insert guarantees double taps never create duplicate exam attempts.
  await db
    .insert(examAttempts)
    .values({
      examId: examRecord.id,
      studentId: student.id,
      questionOrderJson: JSON.stringify(
        orderedQuestions.map((question) => question.id),
      ),
      startedAt: now,
      expiresAt,
    })
    .onConflictDoNothing({
      target: [examAttempts.examId, examAttempts.studentId],
    });

  revalidatePath(`/student/exams/${examRecord.id}`);
  revalidatePath(`/teacher/exams/${examRecord.id}`);

  return { ok: true };
}

export async function submitStudentExamAction(
  examId: string,
): Promise<ActionResult> {
  const student = await requireRole("student");
  if (!isValidUuid(examId)) {
    return { ok: false, error: "Invalid exam." };
  }

  const attempt = await db.query.examAttempts.findFirst({
    where: and(
      eq(examAttempts.examId, examId),
      eq(examAttempts.studentId, student.id),
    ),
    with: {
      exam: true,
    },
  });

  if (!attempt) {
    return { ok: false, error: "No active exam attempt found." };
  }

  if (attempt.isLocked && !attempt.submittedAt) {
    return {
      ok: false,
      error: "Exam is locked. Ask your teacher to unlock or finalize it.",
    };
  }

  await finalizeExamAttemptInDb(attempt.id);

  revalidatePath(`/student/exams/${examId}`);
  revalidatePath(`/student/subjects/${attempt.exam.classSubjectId}`);
  revalidatePath("/student/tasks");
  revalidatePath(`/teacher/exams/${examId}`);
  revalidatePath("/student");

  return { ok: true };
}

export async function unlockExamAttemptAction(
  attemptId: string,
): Promise<ActionResult> {
  const teacher = await requireRole("teacher");
  if (!isValidUuid(attemptId)) {
    return { ok: false, error: "Invalid attempt ID." };
  }

  const attempt = await db.query.examAttempts.findFirst({
    where: eq(examAttempts.id, attemptId),
    with: {
      exam: { with: { classSubject: true } },
    },
  });

  if (!attempt || attempt.exam.classSubject.teacherId !== teacher.id) {
    return { ok: false, error: "Not authorized to unlock this attempt." };
  }

  await db
    .update(examAttempts)
    .set({
      isLocked: false,
      lockedAt: null,
      updatedAt: new Date(),
    })
    .where(eq(examAttempts.id, attempt.id));

  revalidatePath(`/teacher/exams/${attempt.examId}`);
  revalidatePath(`/student/exams/${attempt.examId}`);

  return { ok: true };
}

export async function forceSubmitExamAttemptAction(
  attemptId: string,
): Promise<ActionResult> {
  const teacher = await requireRole("teacher");
  if (!isValidUuid(attemptId)) {
    return { ok: false, error: "Invalid attempt ID." };
  }

  const attempt = await db.query.examAttempts.findFirst({
    where: eq(examAttempts.id, attemptId),
    with: {
      exam: { with: { classSubject: true } },
    },
  });

  if (!attempt || attempt.exam.classSubject.teacherId !== teacher.id) {
    return { ok: false, error: "Not authorized to finalize this attempt." };
  }

  await finalizeExamAttemptInDb(attempt.id);

  revalidatePath(`/teacher/exams/${attempt.examId}`);
  revalidatePath(`/student/exams/${attempt.examId}`);

  return { ok: true };
}

export async function gradeExamEssaysAction(input: {
  attemptId: string;
  grades: Array<{
    questionId: string;
    awardedPoints: number;
    teacherFeedback?: string;
  }>;
}): Promise<ActionResult> {
  const teacher = await requireRole("teacher");
  const parsed = gradeExamEssaysSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid essay grades.",
    };
  }

  const attempt = await db.query.examAttempts.findFirst({
    where: eq(examAttempts.id, parsed.data.attemptId),
    with: {
      exam: {
        with: {
          classSubject: { with: { subject: true } },
          questions: true,
        },
      },
      answers: true,
    },
  });

  if (!attempt || attempt.exam.classSubject.teacherId !== teacher.id) {
    return { ok: false, error: "Not authorized to grade this exam." };
  }

  const questionById = new Map(
    attempt.exam.questions.map((question) => [question.id, question]),
  );

  const finalScore = await db.transaction(async (transaction) => {
    for (const gradeItem of parsed.data.grades) {
      const question = questionById.get(gradeItem.questionId);
      if (!question || question.type !== "essay") {
        continue;
      }

      const clampedPoints = Math.min(
        question.points,
        Math.max(0, gradeItem.awardedPoints),
      );

      await transaction
        .insert(examAnswers)
        .values({
          attemptId: attempt.id,
          questionId: question.id,
          essayText: "",
          awardedPoints: clampedPoints,
          teacherFeedback: gradeItem.teacherFeedback || null,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [examAnswers.attemptId, examAnswers.questionId],
          set: {
            awardedPoints: clampedPoints,
            teacherFeedback: gradeItem.teacherFeedback || null,
            updatedAt: new Date(),
          },
        });
    }

    const updatedAnswers = await transaction.query.examAnswers.findMany({
      where: eq(examAnswers.attemptId, attempt.id),
    });

    const maxPoints = attempt.exam.questions.reduce(
      (sum, question) => sum + question.points,
      0,
    );
    const earnedPoints = updatedAnswers.reduce(
      (sum, answer) => sum + (answer.awardedPoints ?? 0),
      0,
    );
    const percentageScore = computePercentageScore(earnedPoints, maxPoints);

    await transaction
      .update(examAttempts)
      .set({
        gradingStatus: "graded",
        earnedPoints,
        maxPoints,
        score: percentageScore,
        updatedAt: new Date(),
      })
      .where(eq(examAttempts.id, attempt.id));

    return percentageScore;
  });

  await createAndSendNotifications([
    {
      userId: attempt.studentId,
      type: "exam_graded",
      title: `Exam graded: ${attempt.exam.title}`,
      body: `${attempt.exam.classSubject.subject.name} · Score: ${finalScore} / 100`,
      href: `/student/exams/${attempt.examId}`,
      dedupeKey: `exam_graded:${attempt.id}:${finalScore}`,
    },
  ]);

  revalidatePath(`/teacher/exams/${attempt.examId}`);
  revalidatePath(`/student/exams/${attempt.examId}`);
  revalidatePath(`/student/subjects/${attempt.exam.classSubjectId}`);
  revalidatePath("/student/tasks");

  return { ok: true };
}
