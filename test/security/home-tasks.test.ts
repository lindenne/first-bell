import { describe, expect, it } from "vitest";
import type { StudentExamListItem } from "@/features/exams/types";
import {
  getExamForNow,
  getListedExams,
  sortTasksForHome,
} from "@/features/student/home-tasks";
import type { StudentTaskSummary } from "@/features/student/types";

const NOW = new Date("2026-12-21T08:00:00Z");

function buildTask(title: string, dueAt: string | null): StudentTaskSummary {
  return {
    assignmentId: title,
    classSubjectId: "class",
    subjectName: "Mathematics",
    subjectCode: "MATH",
    title,
    dueAt: dueAt ? new Date(dueAt) : null,
    maxScore: 100,
    status: "pending",
    score: null,
  };
}

function buildExam(
  title: string,
  change: Partial<StudentExamListItem>,
): StudentExamListItem {
  return {
    examId: title,
    classSubjectId: "class",
    subjectCode: "MATH",
    subjectName: "Mathematics",
    title,
    durationMinutes: 30,
    startsAt: null,
    endsAt: null,
    questionCount: 4,
    status: "not_started",
    score: null,
    showScoreImmediately: true,
    ...change,
  };
}

describe("student home", () => {
  it("lists what is due next, then no due date, then late work", () => {
    const sorted = sortTasksForHome(
      [
        buildTask("very late", "2026-11-01T00:00:00Z"),
        buildTask("whenever", null),
        buildTask("next week", "2026-12-28T00:00:00Z"),
        buildTask("just late", "2026-12-20T00:00:00Z"),
        buildTask("today", "2026-12-21T15:00:00Z"),
      ],
      NOW,
    );

    expect(sorted.map((task) => task.title)).toEqual([
      "today",
      "next week",
      "whenever",
      "just late",
      "very late",
    ]);
  });

  it("puts a running exam before one that is only open", () => {
    const exams = [
      buildExam("open", {}),
      buildExam("running", { status: "in_progress" }),
    ];

    expect(getExamForNow(exams, NOW)?.title).toBe("running");
  });

  it("hides missed exams and keeps locked and planned ones", () => {
    const exams = [
      buildExam("missed", { endsAt: "2026-12-20T00:00:00Z" }),
      buildExam("handed in", { status: "pending_review" }),
      buildExam("locked", { status: "locked" }),
      buildExam("planned", { startsAt: "2026-12-22T00:00:00Z" }),
    ];

    expect(getExamForNow(exams, NOW)).toBeNull();
    expect(getListedExams(exams, NOW).map((exam) => exam.title)).toEqual([
      "locked",
      "planned",
    ]);
  });
});
