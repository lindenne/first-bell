import type {
  TeacherAssignmentSummary,
  TeacherGradebookRow,
} from "@/features/teacher/types";

const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/;

export function escapeCsvCell(rawValue: string | number | null | undefined): string {
  const stringValue =
    rawValue === null || rawValue === undefined ? "" : String(rawValue);
  // Prefix leading spreadsheet formula characters so exported CSV stays safe in Excel.
  const safeValue = FORMULA_PREFIX_PATTERN.test(stringValue)
    ? `'${stringValue}`
    : stringValue;

  if (
    safeValue.includes(",") ||
    safeValue.includes('"') ||
    safeValue.includes("\n") ||
    safeValue.includes("\r")
  ) {
    return `"${safeValue.replace(/"/g, '""')}"`;
  }

  return safeValue;
}

export function buildGradebookFileName(
  className: string,
  subjectCode: string,
): string {
  const cleanClass = className.replace(/[^a-zA-Z0-9_-]+/g, "_");
  const cleanCode = subjectCode.replace(/[^a-zA-Z0-9_-]+/g, "_");

  return `Rekap_Nilai_${cleanClass}_${cleanCode}.csv`;
}

export function buildGradebookCsv(input: {
  assignments: TeacherAssignmentSummary[];
  rows: TeacherGradebookRow[];
  headers: {
    nis: string;
    studentName: string;
    missingCount: string;
    average: string;
    submittedLabel: string;
    missingLabel: string;
  };
}): string {
  const { assignments, rows, headers } = input;

  const headerRow = [
    headers.nis,
    headers.studentName,
    ...assignments.map(
      (assignmentItem) =>
        `${assignmentItem.title} (/${assignmentItem.maxScore})`,
    ),
    headers.missingCount,
    headers.average,
  ];

  const dataRows = rows.map((rowItem) => {
    const scoreCells = assignments.map((assignmentItem) => {
      const cell = rowItem.cells[assignmentItem.assignmentId];
      if (!cell || cell.status === "missing") {
        return headers.missingLabel;
      }

      if (cell.status === "submitted") {
        return headers.submittedLabel;
      }

      return cell.score ?? "";
    });

    const formattedAverage =
      rowItem.averageScore === null ? "" : rowItem.averageScore.toFixed(1);

    return [
      rowItem.username,
      rowItem.fullName,
      ...scoreCells,
      rowItem.missingCount,
      formattedAverage,
    ];
  });

  const csvLines = [headerRow, ...dataRows].map((lineCells) =>
    lineCells.map((cellValue) => escapeCsvCell(cellValue)).join(","),
  );

  // Include UTF8 BOM so Microsoft Excel detects non ASCII characters automatically.
  return `\uFEFF${csvLines.join("\r\n")}`;
}
