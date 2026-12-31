import { getScorePercent } from "@/features/grading/average";
import type {
  GradebookSort,
  TeacherGradebookCell,
  TeacherGradebookRow,
} from "./types";

export function isCellBelowKkm(
  cell: TeacherGradebookCell | undefined,
  kkm: number,
): boolean {
  const percent = cell ? getScorePercent(cell) : null;

  return percent !== null && percent < kkm;
}

export function isRowBelowKkm(row: TeacherGradebookRow, kkm: number): boolean {
  return row.averageScore !== null && row.averageScore < kkm;
}

/** Work a student turned in that has no score yet. */
export function getWaitingCount(row: TeacherGradebookRow): number {
  return Object.values(row.cells).filter((cell) => cell.status === "submitted")
    .length;
}

/** Rows arrive in name order, and students who tie stay in that order. */
export function sortGradebook(
  rows: TeacherGradebookRow[],
  sort: GradebookSort,
): TeacherGradebookRow[] {
  if (sort === "lowest_average") {
    // No average means nothing is graded yet, which is not the same as a low score.
    return rows.toSorted(
      (first, second) =>
        (first.averageScore ?? Infinity) - (second.averageScore ?? Infinity) || 0,
    );
  }

  if (sort === "most_missing") {
    return rows.toSorted(
      (first, second) => second.missingCount - first.missingCount,
    );
  }

  return rows;
}

export function summarizeGradebook(rows: TeacherGradebookRow[]) {
  const averages = rows
    .map((row) => row.averageScore)
    .filter((average) => average !== null);
  const cells = rows.flatMap((row) => Object.values(row.cells));

  return {
    average:
      averages.length > 0
        ? averages.reduce((sum, average) => sum + average, 0) / averages.length
        : null,
    gradedCount: cells.filter((cell) => cell.status === "graded").length,
    waitingCount: cells.filter((cell) => cell.status === "submitted").length,
    missingCount: cells.filter((cell) => cell.status === "missing").length,
  };
}
