import type { StudentAttendanceRecapRow } from "@/features/attendance/types";
import { escapeCsvCell } from "./gradebook-csv";

export function buildAttendanceFileName(
  scopeLabel: string,
  month: string,
): string {
  const cleanScope = scopeLabel.replace(/[^a-zA-Z0-9_-]+/g, "_");
  const cleanMonth = month.replace(/[^0-9-]+/g, "");

  return `Absensi_${cleanScope}_${cleanMonth}.csv`;
}

export function buildAttendanceCsv(input: {
  rows: Array<
    StudentAttendanceRecapRow & {
      className?: string;
    }
  >;
  includeClassColumn?: boolean;
  headers: {
    nis: string;
    studentName: string;
    className?: string;
    present: string;
    sick: string;
    excused: string;
    absent: string;
    totalSessions: string;
    attendanceRate: string;
  };
}): string {
  const { rows, includeClassColumn = false, headers } = input;

  const headerRow = [
    headers.nis,
    headers.studentName,
    ...(includeClassColumn ? [headers.className ?? "Class"] : []),
    headers.present,
    headers.sick,
    headers.excused,
    headers.absent,
    headers.totalSessions,
    headers.attendanceRate,
  ];

  const dataRows = rows.map((rowItem) => {
    const rateLabel =
      rowItem.attendanceRate === null ? "" : `${rowItem.attendanceRate}%`;

    return [
      rowItem.studentUsername,
      rowItem.studentName,
      ...(includeClassColumn ? [rowItem.className ?? ""] : []),
      rowItem.presentCount,
      rowItem.sickCount,
      rowItem.excusedCount,
      rowItem.absentCount,
      rowItem.totalSessions,
      rateLabel,
    ];
  });

  const csvLines = [headerRow, ...dataRows].map((rowCells) =>
    rowCells.map((cellValue) => escapeCsvCell(cellValue)).join(","),
  );

  // Prefix UTF8 BOM so Excel opens Indonesian names cleanly without mangled characters.
  return `\uFEFF${csvLines.join("\r\n")}`;
}
