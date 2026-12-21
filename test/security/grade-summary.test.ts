import { describe, expect, it } from "vitest";
import {
  isCellBelowKkm,
  isRowBelowKkm,
  summarizeGradebook,
} from "@/features/teacher/grade-summary";
import type {
  TeacherGradebookCell,
  TeacherGradebookRow,
} from "@/features/teacher/types";
import { fillCopy } from "@/lib/i18n/fill-copy";

function buildCell(
  status: TeacherGradebookCell["status"],
  score: number | null,
  maxScore = 100,
): TeacherGradebookCell {
  return { assignmentId: status, status, score, maxScore };
}

function buildRow(
  averageScore: number | null,
  cells: TeacherGradebookCell[],
): TeacherGradebookRow {
  return {
    studentId: "student",
    username: "1",
    fullName: "Student",
    cells: Object.fromEntries(cells.map((cell) => [cell.assignmentId, cell])),
    gradedCount: 0,
    missingCount: 0,
    averageScore,
  };
}

describe("grade summary", () => {
  it("compares scores with KKM as a share of the maximum", () => {
    expect(isCellBelowKkm(buildCell("graded", 9, 10), 75)).toBe(false);
    expect(isCellBelowKkm(buildCell("graded", 7, 10), 75)).toBe(true);
    expect(isCellBelowKkm(buildCell("missing", null), 75)).toBe(false);
  });

  it("leaves students without grades out of the average", () => {
    const summary = summarizeGradebook([
      buildRow(80, [buildCell("graded", 80), buildCell("submitted", null)]),
      buildRow(null, [buildCell("missing", null)]),
    ]);

    expect(summary).toEqual({
      average: 80,
      gradedCount: 1,
      waitingCount: 1,
      missingCount: 1,
    });
    expect(isRowBelowKkm(buildRow(null, []), 75)).toBe(false);
  });

  it("fills named gaps and leaves unknown ones alone", () => {
    expect(fillCopy("{count} of {total} {other}", { count: 0, total: 3 })).toBe(
      "0 of 3 {other}",
    );
  });
});
