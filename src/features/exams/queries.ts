import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  classStudents,
  classSubjects,
  examAttempts,
  examQuestions,
  exams,
} from "@/db/schema";
import { canStudentAccessClass, isValidUuid } from "@/lib/access";
import { getShuffledOptionsForQuestion } from "@/lib/exam-helpers";
import type {
  ExamOptionLetter,
  ExamSummaryItem,
  StudentExamListItem,
  StudentExamQuestionView,
  StudentExamRunnerData,
  TeacherExamAttemptRow,
  TeacherExamDetail,
} from "./types";

export async function getDatabaseNow(): Promise<Date> {
  const result = await db.execute<{ now_ts: Date | string }>(
    sql`SELECT NOW() AS now_ts`,
  );
  const rawValue = result.rows[0]?.now_ts;

  return rawValue ? new Date(rawValue) : new Date(0);
}

function resolveAttemptStatus(attempt: {
  submittedAt: Date | null;
  isLocked: boolean;
  gradingStatus: "in_progress" | "pending_review" | "graded";
} | null): TeacherExamAttemptRow["status"] {
  if (!attempt) {
    return "not_started";
  }

  if (attempt.submittedAt) {
    return attempt.gradingStatus === "graded" ? "graded" : "pending_review";
  }

  if (attempt.isLocked) {
    return "locked";
  }

  return "in_progress";
}

export async function getTeacherExamsForClass(
  teacherId: string,
  classSubjectId: string,
): Promise<ExamSummaryItem[]> {
  if (!isValidUuid(classSubjectId)) {
    return [];
  }

  const classSubject = await db.query.classSubjects.findFirst({
    where: and(
      eq(classSubjects.id, classSubjectId),
      eq(classSubjects.teacherId, teacherId),
    ),
    with: {
      schoolClass: {
        with: {
          students: {
            with: { student: true },
          },
        },
      },
      subject: true,
    },
  });

  if (!classSubject) {
    return [];
  }

  const totalStudents = classSubject.schoolClass.students.filter(
    (enrollment) => enrollment.student.isActive,
  ).length;

  const examRows = await db.query.exams.findMany({
    where: eq(exams.classSubjectId, classSubject.id),
    orderBy: [desc(exams.createdAt)],
    with: {
      questions: true,
      attempts: true,
    },
  });

  return examRows.map((examRecord) => {
    const totalPoints = examRecord.questions.reduce(
      (runningSum, question) => runningSum + question.points,
      0,
    );

    let submittedCount = 0;
    let inProgressCount = 0;
    let lockedCount = 0;
    let pendingReviewCount = 0;

    for (const attempt of examRecord.attempts) {
      if (attempt.submittedAt) {
        submittedCount += 1;
        if (attempt.gradingStatus === "pending_review") {
          pendingReviewCount += 1;
        }
      } else if (attempt.isLocked) {
        lockedCount += 1;
      } else {
        inProgressCount += 1;
      }
    }

    return {
      examId: examRecord.id,
      classSubjectId: classSubject.id,
      className: classSubject.schoolClass.name,
      subjectCode: classSubject.subject.code,
      subjectName: classSubject.subject.name,
      title: examRecord.title,
      durationMinutes: examRecord.durationMinutes,
      startsAt: examRecord.startsAt ? examRecord.startsAt.toISOString() : null,
      endsAt: examRecord.endsAt ? examRecord.endsAt.toISOString() : null,
      questionCount: examRecord.questions.length,
      totalPoints,
      isPublished: examRecord.isPublished,
      submittedCount,
      inProgressCount,
      lockedCount,
      pendingReviewCount,
      totalStudents,
    };
  });
}

const ATTEMPT_STATUS_PRIORITY: Record<TeacherExamAttemptRow["status"], number> =
  {
    locked: 0,
    pending_review: 1,
    in_progress: 2,
    graded: 3,
    not_started: 4,
  };

export async function getTeacherExamDetail(
  teacherId: string,
  examId: string,
): Promise<TeacherExamDetail | null> {
  if (!isValidUuid(examId)) {
    return null;
  }

  const examRecord = await db.query.exams.findFirst({
    where: eq(exams.id, examId),
    with: {
      classSubject: {
        with: {
          schoolClass: {
            with: {
              students: {
                with: { student: true },
              },
            },
          },
          subject: true,
        },
      },
      questions: {
        orderBy: [asc(examQuestions.orderIndex), asc(examQuestions.createdAt)],
      },
      attempts: {
        with: {
          answers: true,
        },
      },
    },
  });

  if (!examRecord || examRecord.classSubject.teacherId !== teacherId) {
    return null;
  }

  const totalPoints = examRecord.questions.reduce(
    (runningSum, question) => runningSum + question.points,
    0,
  );
  const hasEssayQuestions = examRecord.questions.some(
    (question) => question.type === "essay",
  );

  const attemptByStudentId = new Map(
    examRecord.attempts.map((attempt) => [attempt.studentId, attempt]),
  );

  const activeStudents = examRecord.classSubject.schoolClass.students
    .map((enrollment) => enrollment.student)
    .filter((student) => student.isActive);

  const attempts: TeacherExamAttemptRow[] = activeStudents
    .map((student) => {
      const attempt = attemptByStudentId.get(student.id) ?? null;
      const answerByQuestionId = new Map(
        (attempt?.answers ?? []).map((answer) => [answer.questionId, answer]),
      );

      const answeredCount = (attempt?.answers ?? []).filter(
        (answer) =>
          Boolean(answer.selectedOption) ||
          Boolean(answer.essayText && answer.essayText.trim().length > 0),
      ).length;

      return {
        studentId: student.id,
        studentName: student.fullName,
        studentUsername: student.username,
        attemptId: attempt?.id ?? null,
        status: resolveAttemptStatus(attempt),
        startedAt: attempt?.startedAt.toISOString() ?? null,
        submittedAt: attempt?.submittedAt?.toISOString() ?? null,
        isLocked: attempt?.isLocked ?? false,
        violationCount: attempt?.violationCount ?? 0,
        lastViolationReason: attempt?.lastViolationReason ?? null,
        answeredCount,
        earnedPoints: attempt?.earnedPoints ?? null,
        maxPoints: attempt?.maxPoints ?? null,
        score: attempt?.score ?? null,
        answers: examRecord.questions.map((question) => {
          const saved = answerByQuestionId.get(question.id);

          return {
            questionId: question.id,
            type: question.type,
            prompt: question.prompt,
            maxPoints: question.points,
            selectedOption: (saved?.selectedOption as ExamOptionLetter) ?? null,
            correctOption:
              (question.correctOption as ExamOptionLetter) ?? null,
            essayText: saved?.essayText ?? null,
            awardedPoints: saved?.awardedPoints ?? null,
            teacherFeedback: saved?.teacherFeedback ?? null,
          };
        }),
      };
    })
    .sort((firstRow, secondRow) => {
      const priorityDiff =
        ATTEMPT_STATUS_PRIORITY[firstRow.status] -
        ATTEMPT_STATUS_PRIORITY[secondRow.status];

      if (priorityDiff !== 0) {
        return priorityDiff;
      }

      return firstRow.studentName.localeCompare(secondRow.studentName);
    });

  return {
    examId: examRecord.id,
    classSubjectId: examRecord.classSubjectId,
    className: examRecord.classSubject.schoolClass.name,
    subjectCode: examRecord.classSubject.subject.code,
    subjectName: examRecord.classSubject.subject.name,
    title: examRecord.title,
    description: examRecord.description,
    durationMinutes: examRecord.durationMinutes,
    startsAt: examRecord.startsAt ? examRecord.startsAt.toISOString() : null,
    endsAt: examRecord.endsAt ? examRecord.endsAt.toISOString() : null,
    shuffleQuestions: examRecord.shuffleQuestions,
    showScoreImmediately: examRecord.showScoreImmediately,
    isPublished: examRecord.isPublished,
    totalPoints,
    hasEssayQuestions,
    questions: examRecord.questions.map((question) => ({
      id: question.id,
      orderIndex: question.orderIndex,
      type: question.type,
      prompt: question.prompt,
      optionA: question.optionA,
      optionB: question.optionB,
      optionC: question.optionC,
      optionD: question.optionD,
      correctOption: (question.correctOption as ExamOptionLetter) ?? null,
      points: question.points,
    })),
    attempts,
  };
}

export async function getStudentExamsForSubject(
  studentId: string,
  classSubjectId: string,
): Promise<StudentExamListItem[]> {
  if (!isValidUuid(classSubjectId)) {
    return [];
  }

  const classSubject = await db.query.classSubjects.findFirst({
    where: eq(classSubjects.id, classSubjectId),
    with: { subject: true },
  });

  if (!classSubject) {
    return [];
  }

  const allowed = await canStudentAccessClass(studentId, classSubject.classId);
  if (!allowed) {
    return [];
  }

  const publishedExams = await db.query.exams.findMany({
    where: and(
      eq(exams.classSubjectId, classSubject.id),
      eq(exams.isPublished, true),
    ),
    orderBy: [desc(exams.createdAt)],
    with: {
      questions: { columns: { id: true } },
      attempts: {
        where: eq(examAttempts.studentId, studentId),
      },
    },
  });

  return publishedExams.map((examRecord) => {
    const attempt = examRecord.attempts[0] ?? null;
    const status = resolveAttemptStatus(attempt);
    const canSeeScore =
      status === "graded" &&
      (examRecord.showScoreImmediately || attempt?.gradingStatus === "graded");

    return {
      examId: examRecord.id,
      classSubjectId: classSubject.id,
      subjectCode: classSubject.subject.code,
      subjectName: classSubject.subject.name,
      title: examRecord.title,
      durationMinutes: examRecord.durationMinutes,
      startsAt: examRecord.startsAt ? examRecord.startsAt.toISOString() : null,
      endsAt: examRecord.endsAt ? examRecord.endsAt.toISOString() : null,
      questionCount: examRecord.questions.length,
      status,
      score: canSeeScore ? (attempt?.score ?? null) : null,
      showScoreImmediately: examRecord.showScoreImmediately,
    };
  });
}

export async function getStudentActiveExamsForHome(
  studentId: string,
): Promise<StudentExamListItem[]> {
  const enrollment = await db.query.classStudents.findFirst({
    where: eq(classStudents.studentId, studentId),
  });

  if (!enrollment) {
    return [];
  }

  const subjectPairs = await db.query.classSubjects.findMany({
    where: eq(classSubjects.classId, enrollment.classId),
    with: { subject: true },
  });

  const pairIds = subjectPairs.map((pair) => pair.id);
  if (pairIds.length === 0) {
    return [];
  }

  const publishedExams = await db.query.exams.findMany({
    where: and(
      inArray(exams.classSubjectId, pairIds),
      eq(exams.isPublished, true),
    ),
    orderBy: [desc(exams.createdAt)],
    with: {
      classSubject: {
        with: { subject: true },
      },
      questions: { columns: { id: true } },
      attempts: {
        where: eq(examAttempts.studentId, studentId),
      },
    },
  });

  return publishedExams
    .map((examRecord) => {
      const attempt = examRecord.attempts[0] ?? null;
      const status = resolveAttemptStatus(attempt);

      return {
        examId: examRecord.id,
        classSubjectId: examRecord.classSubjectId,
        subjectCode: examRecord.classSubject.subject.code,
        subjectName: examRecord.classSubject.subject.name,
        title: examRecord.title,
        durationMinutes: examRecord.durationMinutes,
        startsAt: examRecord.startsAt
          ? examRecord.startsAt.toISOString()
          : null,
        endsAt: examRecord.endsAt ? examRecord.endsAt.toISOString() : null,
        questionCount: examRecord.questions.length,
        status,
        score: status === "graded" ? (attempt?.score ?? null) : null,
        showScoreImmediately: examRecord.showScoreImmediately,
      };
    })
    .filter((item) => item.status !== "graded")
    .slice(0, 5);
}

export async function getStudentExamRunnerData(
  studentId: string,
  examId: string,
): Promise<StudentExamRunnerData | null> {
  if (!isValidUuid(examId)) {
    return null;
  }

  const [serverNow, examRecord] = await Promise.all([
    getDatabaseNow(),
    db.query.exams.findFirst({
      where: and(eq(exams.id, examId), eq(exams.isPublished, true)),
      with: {
        classSubject: {
          with: {
            schoolClass: true,
            subject: true,
          },
        },
        questions: {
          orderBy: [asc(examQuestions.orderIndex), asc(examQuestions.createdAt)],
        },
        attempts: {
          where: eq(examAttempts.studentId, studentId),
          with: { answers: true },
        },
      },
    }),
  ]);

  if (!examRecord) {
    return null;
  }

  const allowed = await canStudentAccessClass(
    studentId,
    examRecord.classSubject.classId,
  );
  if (!allowed) {
    return null;
  }

  const attempt = examRecord.attempts[0] ?? null;
  const totalPoints = examRecord.questions.reduce(
    (runningSum, question) => runningSum + question.points,
    0,
  );
  const hasEssayQuestions = examRecord.questions.some(
    (question) => question.type === "essay",
  );

  // Never expose question text or answer choices before starting or while locked.
  let questionsForStudent: StudentExamQuestionView[] = [];
  const savedAnswers: StudentExamRunnerData["savedAnswers"] = {};

  if (attempt && !attempt.submittedAt && !attempt.isLocked) {
    let frozenIds: string[] = [];
    try {
      const parsedOrder = JSON.parse(attempt.questionOrderJson);
      if (Array.isArray(parsedOrder)) {
        frozenIds = parsedOrder.filter(
          (item): item is string => typeof item === "string",
        );
      }
    } catch {
      frozenIds = [];
    }

    const questionById = new Map(
      examRecord.questions.map((question) => [question.id, question]),
    );
    const orderedQuestions = frozenIds
      .map((questionId) => questionById.get(questionId))
      .filter((item): item is (typeof examRecord.questions)[number] =>
        Boolean(item),
      );

    for (const question of examRecord.questions) {
      if (!orderedQuestions.some((existing) => existing.id === question.id)) {
        orderedQuestions.push(question);
      }
    }

    questionsForStudent = orderedQuestions.map((question) => ({
      id: question.id,
      type: question.type,
      prompt: question.prompt,
      points: question.points,
      options:
        question.type === "multiple_choice"
          ? getShuffledOptionsForQuestion(question, attempt.id)
          : [],
    }));

    for (const answer of attempt.answers) {
      savedAnswers[answer.questionId] = {
        selectedOption: (answer.selectedOption as ExamOptionLetter) ?? null,
        essayText: answer.essayText ?? "",
      };
    }
  }

  const canDisplayScore =
    attempt?.submittedAt !== null &&
    attempt?.submittedAt !== undefined &&
    (examRecord.showScoreImmediately || attempt.gradingStatus === "graded");

  return {
    examId: examRecord.id,
    classSubjectId: examRecord.classSubjectId,
    className: examRecord.classSubject.schoolClass.name,
    subjectCode: examRecord.classSubject.subject.code,
    subjectName: examRecord.classSubject.subject.name,
    title: examRecord.title,
    description: examRecord.description,
    durationMinutes: examRecord.durationMinutes,
    startsAt: examRecord.startsAt ? examRecord.startsAt.toISOString() : null,
    endsAt: examRecord.endsAt ? examRecord.endsAt.toISOString() : null,
    showScoreImmediately: examRecord.showScoreImmediately,
    questionCount: examRecord.questions.length,
    totalPoints,
    hasEssayQuestions,
    serverNowIso: serverNow.toISOString(),
    attempt: attempt
      ? {
          attemptId: attempt.id,
          startedAt: attempt.startedAt.toISOString(),
          expiresAt: attempt.expiresAt.toISOString(),
          submittedAt: attempt.submittedAt?.toISOString() ?? null,
          isLocked: attempt.isLocked,
          violationCount: attempt.violationCount,
          lastViolationReason: attempt.lastViolationReason,
          gradingStatus: attempt.gradingStatus,
          earnedPoints: canDisplayScore ? attempt.earnedPoints : null,
          maxPoints: canDisplayScore ? attempt.maxPoints : null,
          score: canDisplayScore ? attempt.score : null,
        }
      : null,
    questions: questionsForStudent,
    savedAnswers,
  };
}
