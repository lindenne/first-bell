import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db, postgresPool } from "@/db";
import {
  classes,
  classSubjects,
  examAnswers,
  examAttempts,
  examQuestions,
  exams,
  subjects,
  users,
} from "@/db/schema";
import { finalizeExamAttemptInDb } from "@/features/exams/finalize-attempt";
import { getStudentExamRunnerData } from "@/features/exams/queries";

describe("PostgreSQL 17 exam concurrency, locking, and privacy", () => {
  afterAll(async () => {
    await postgresPool.end();
  });

  it("handles concurrent start/answer/submit bursts and hides answer keys", async () => {
    const [class7A, mathSubject, bimaUser, nadiaUser] = await Promise.all([
      db.query.classes.findFirst({ where: eq(classes.name, "7A") }),
      db.query.subjects.findFirst({ where: eq(subjects.code, "MATH") }),
      db.query.users.findFirst({ where: eq(users.username, "260714") }),
      db.query.users.findFirst({ where: eq(users.username, "260703") }),
    ]);

    expect(class7A).toBeDefined();
    expect(mathSubject).toBeDefined();
    expect(bimaUser).toBeDefined();
    expect(nadiaUser).toBeDefined();

    const math7A = await db.query.classSubjects.findFirst({
      where: and(
        eq(classSubjects.classId, class7A!.id),
        eq(classSubjects.subjectId, mathSubject!.id),
      ),
    });
    expect(math7A).toBeDefined();

    // A throwaway exam, so this never touches answers somebody really gave.
    const [ownExam] = await db
      .insert(exams)
      .values({
        classSubjectId: math7A!.id,
        authorId: math7A!.teacherId,
        title: "Integration test exam",
        isPublished: true,
      })
      .returning();

    try {
      const choices = { optionA: "1", optionB: "2", optionC: "3", optionD: "4" };
      const questions = await db
        .insert(examQuestions)
        .values([
          ...["A", "B", "C"].map((correctOption, orderIndex) => ({
            examId: ownExam.id,
            orderIndex,
            type: "multiple_choice" as const,
            prompt: `Question ${orderIndex + 1}`,
            ...choices,
            correctOption,
            points: 25,
          })),
          {
            examId: ownExam.id,
            orderIndex: 3,
            type: "essay" as const,
            prompt: "Explain your steps.",
            points: 25,
          },
        ])
        .returning();

      // Unenrolled 7B student cannot access 7A exam.
      const nadiaData = await getStudentExamRunnerData(
        nadiaUser!.id,
        ownExam.id,
      );
      expect(nadiaData).toBeNull();

      const now = new Date();
      const expiresAt = new Date(now.getTime() + 30 * 60 * 1000);
      const orderJson = JSON.stringify(
        questions.map((question) => question.id),
      );

      // 5 simultaneous start attempts must yield exactly 1 canonical row.
      await Promise.all(
        Array.from({ length: 5 }).map(() =>
          db
            .insert(examAttempts)
            .values({
              examId: ownExam.id,
              studentId: bimaUser!.id,
              questionOrderJson: orderJson,
              startedAt: now,
              expiresAt,
            })
            .onConflictDoNothing({
              target: [examAttempts.examId, examAttempts.studentId],
            }),
        ),
      );

      const attemptRows = await db.query.examAttempts.findMany({
        where: and(
          eq(examAttempts.examId, ownExam.id),
          eq(examAttempts.studentId, bimaUser!.id),
        ),
      });
      expect(attemptRows).toHaveLength(1);
      const createdAttemptId = attemptRows[0].id;

      // Active student payload must never leak correctOption.
      const activeRunner = await getStudentExamRunnerData(
        bimaUser!.id,
        ownExam.id,
      );
      expect(activeRunner).not.toBeNull();
      expect(activeRunner!.questions).toHaveLength(questions.length);
      expect(JSON.stringify(activeRunner)).not.toContain("correctOption");

      // Concurrent row level answer upserts preserve every question without races.
      await Promise.all(
        questions.map((question) =>
          db
            .insert(examAnswers)
            .values({
              attemptId: createdAttemptId,
              questionId: question.id,
              selectedOption:
                question.type === "multiple_choice"
                  ? question.correctOption
                  : null,
              essayText:
                question.type === "essay" ? "Add 3 and subtract 2x." : null,
            })
            .onConflictDoUpdate({
              target: [examAnswers.attemptId, examAnswers.questionId],
              set: {
                selectedOption:
                  question.type === "multiple_choice"
                    ? question.correctOption
                    : null,
                essayText:
                  question.type === "essay" ? "Add 3 and subtract 2x." : null,
              },
            }),
        ),
      );

      // Locking an attempt hides all questions from server payloads immediately.
      await db
        .update(examAttempts)
        .set({ isLocked: true, violationCount: 1 })
        .where(eq(examAttempts.id, createdAttemptId));

      const lockedRunner = await getStudentExamRunnerData(
        bimaUser!.id,
        ownExam.id,
      );
      expect(lockedRunner?.attempt?.isLocked).toBe(true);
      expect(lockedRunner?.questions).toHaveLength(0);

      // Simultaneous final submits grade exactly once via atomic conditional update.
      const [firstSubmit, secondSubmit, thirdSubmit] = await Promise.all([
        finalizeExamAttemptInDb(createdAttemptId),
        finalizeExamAttemptInDb(createdAttemptId),
        finalizeExamAttemptInDb(createdAttemptId),
      ]);

      const winners = [firstSubmit, secondSubmit, thirdSubmit].filter(
        (result) => !result.alreadySubmitted,
      );
      expect(winners).toHaveLength(1);
      expect(winners[0].gradingStatus).toBe("pending_review");

      const savedAttempt = await db.query.examAttempts.findFirst({
        where: eq(examAttempts.id, createdAttemptId),
      });
      expect(savedAttempt?.earnedPoints).toBe(75);
      expect(savedAttempt?.maxPoints).toBe(100);
      expect(savedAttempt?.gradingStatus).toBe("pending_review");
    } finally {
      await db.delete(exams).where(eq(exams.id, ownExam.id));
    }
  });
});
