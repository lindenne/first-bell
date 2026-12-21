import { describe, expect, it } from "vitest";
import { getAverageScore, sortAttempts } from "@/features/exams/exam-results";
import type { TeacherExamAttemptRow } from "@/features/exams/types";

function buildAttempt(
  status: TeacherExamAttemptRow["status"],
  score: number | null = null,
): TeacherExamAttemptRow {
  return {
    studentId: status,
    studentName: status,
    studentUsername: "1",
    attemptId: null,
    status,
    startedAt: null,
    submittedAt: null,
    isLocked: status === "locked",
    violationCount: 0,
    lastViolationReason: null,
    answeredCount: 0,
    earnedPoints: null,
    maxPoints: null,
    score,
    answers: [],
  };
}

describe("exam results", () => {
  it("puts locked students and essays to grade first and keeps everyone", () => {
    const sorted = sortAttempts([
      buildAttempt("not_started"),
      buildAttempt("graded", 80),
      buildAttempt("in_progress"),
      buildAttempt("locked"),
      buildAttempt("pending_review"),
    ]);

    expect(sorted.map((attempt) => attempt.status)).toEqual([
      "locked",
      "pending_review",
      "in_progress",
      "graded",
      "not_started",
    ]);
  });

  it("averages only students who have a score", () => {
    expect(getAverageScore([buildAttempt("in_progress")])).toBeNull();
    expect(
      getAverageScore([
        buildAttempt("graded", 80),
        buildAttempt("graded", 0),
        buildAttempt("locked"),
      ]),
    ).toBe(40);
  });
});
