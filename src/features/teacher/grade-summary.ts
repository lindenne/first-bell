import type { TeacherGradebookCell, TeacherGradebookRow } from "./types";

/** KKM is out of 100, so compare a share of the maximum and not the raw score. */
export function isCellBelowKkm(
  cell: TeacherGradebookCell | undefined,
  kkm: number,
): boolean {
  if (!cell || cell.score === null || cell.maxScore <= 0) {
    return false;
  }

  return (cell.score / cell.maxScore) * 100 < kkm;
}

export function isRowBelowKkm(row: TeacherGradebookRow, kkm: number): boolean {
  return row.averageScore !== null && row.averageScore < kkm;
}

/** Work a student turned in that has no score yet. */
export function getWaitingCount(row: TeacherGradebookRow): number {
  return Object.values(row.cells).filter((cell) => cell.status === "submitted")
    .length;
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
