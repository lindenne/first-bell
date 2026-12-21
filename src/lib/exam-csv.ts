import type { TeacherExamAttemptRow } from "@/features/exams/types";
import { escapeCsvCell } from "./gradebook-csv";

export function buildExamFileName(
  className: string,
  examTitle: string,
): string {
  const cleanClass = className.replace(/[^a-zA-Z0-9_-]+/g, "_");
  const cleanTitle = examTitle.replace(/[^a-zA-Z0-9_-]+/g, "_").slice(0, 40);

  return `Ujian_${cleanClass}_${cleanTitle}.csv`;
}

export function buildExamResultsCsv(input: {
  attempts: TeacherExamAttemptRow[];
  headers: {
    nis: string;
    studentName: string;
    status: string;
    violations: string;
    score: string;
    submittedAt: string;
  };
  statusLabels: Record<TeacherExamAttemptRow["status"], string>;
}): string {
  const { attempts, headers, statusLabels } = input;

  const headerRow = [
    headers.nis,
    headers.studentName,
    headers.status,
    headers.violations,
    headers.score,
    headers.submittedAt,
  ];

  const dataRows = attempts.map((rowItem) => [
    rowItem.studentUsername,
    rowItem.studentName,
    statusLabels[rowItem.status],
    rowItem.violationCount,
    rowItem.score !== null ? rowItem.score : "",
    rowItem.submittedAt ?? "",
  ]);

  const csvLines = [headerRow, ...dataRows].map((rowCells) =>
    rowCells.map((cellValue) => escapeCsvCell(cellValue)).join(","),
  );

  // Prefix UTF8 BOM so Excel opens Indonesian names cleanly without mangled characters.
  return `\uFEFF${csvLines.join("\r\n")}`;
}
