import { describe, expect, it } from "vitest";
import { buildExamFileName, buildExamResultsCsv } from "@/lib/exam-csv";
import {
  computePercentageScore,
  deterministicShuffle,
  getShuffledOptionsForQuestion,
} from "@/lib/exam-helpers";

describe("Exam helpers and CSV export", () => {
  it("produces deterministic shuffles and valid percentage scores", () => {
    const items = ["q1", "q2", "q3", "q4", "q5"];
    const firstOrder = deterministicShuffle(items, "attempt-1", (item) => item);
    const secondOrder = deterministicShuffle(
      items,
      "attempt-1",
      (item) => item,
    );

    expect(firstOrder).toEqual(secondOrder);
    expect(new Set(firstOrder)).toEqual(new Set(items));

    const optionsFirst = getShuffledOptionsForQuestion(
      {
        id: "q1",
        optionA: "One",
        optionB: "Two",
        optionC: "Three",
        optionD: "Four",
      },
      "attempt-1",
    );
    const optionsSecond = getShuffledOptionsForQuestion(
      {
        id: "q1",
        optionA: "One",
        optionB: "Two",
        optionC: "Three",
        optionD: "Four",
      },
      "attempt-1",
    );
    expect(optionsFirst).toEqual(optionsSecond);
    expect(optionsFirst).toHaveLength(4);

    expect(computePercentageScore(75, 100)).toBe(75);
    expect(computePercentageScore(3, 4)).toBe(75);
    expect(computePercentageScore(0, 0)).toBe(0);
  });

  it("neutralizes spreadsheet formulas in exported exam CSV", () => {
    expect(buildExamFileName("7A", "Quiz: Chapter 3!")).toBe(
      "Ujian_7A_Quiz_Chapter_3_.csv",
    );

    const csvOutput = buildExamResultsCsv({
      attempts: [
        {
          studentId: "s1",
          studentName: "=HYPERLINK(\"http://evil\")",
          studentUsername: "260714",
          attemptId: "a1",
          status: "graded",
          startedAt: "2026-12-10T01:00:00.000Z",
          submittedAt: "2026-12-10T01:15:00.000Z",
          isLocked: false,
          violationCount: 1,
          lastViolationReason: "Left exam window",
          answeredCount: 4,
          earnedPoints: 75,
          maxPoints: 100,
          score: 75,
          answers: [],
        },
      ],
      headers: {
        nis: "NIS",
        studentName: "Student",
        status: "Status",
        violations: "Flags",
        score: "Score",
        submittedAt: "Submitted",
      },
      statusLabels: {
        not_started: "Not Started",
        in_progress: "In Progress",
        locked: "Locked",
        pending_review: "Pending Review",
        graded: "Graded",
      },
    });

    expect(csvOutput.startsWith("\uFEFF")).toBe(true);
    expect(csvOutput).toContain("'=HYPERLINK(");
  });
});
