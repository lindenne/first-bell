import type {
  AdminAttendanceClassRow,
  AttendanceStatus,
  StatusCounts,
} from "./types";

export const OFTEN_ABSENT_DAYS = 3;

export function calculateAttendanceRate(
  presentCount: number,
  totalSessions: number,
): number | null {
  if (totalSessions === 0) {
    return null;
  }

  return Math.round((presentCount / totalSessions) * 100);
}

export interface StatusTotal {
  studentId: string;
  status: AttendanceStatus;
  lessonCount: number;
  dayCount: number;
}

export interface StudentAttendance {
  counts: StatusCounts;
  absentDays: number;
}

export function groupStatusTotals(
  totals: StatusTotal[],
): Map<string, StudentAttendance> {
  const attendanceByStudent = new Map<string, StudentAttendance>();

  for (const { studentId, status, lessonCount, dayCount } of totals) {
    const attendance = attendanceByStudent.get(studentId) ?? {
      counts: { present: 0, sick: 0, excused: 0, absent: 0 },
      absentDays: 0,
    };

    attendance.counts[status] = lessonCount;

    if (status === "absent") {
      attendance.absentDays = dayCount;
    }

    attendanceByStudent.set(studentId, attendance);
  }

  return attendanceByStudent;
}

/** Lowest attendance first. A class without any attendance yet comes last. */
export function sortByAttendance(
  classes: AdminAttendanceClassRow[],
): AdminAttendanceClassRow[] {
  return classes.toSorted(
    (firstClass, secondClass) =>
      (firstClass.attendanceRate ?? 101) -
        (secondClass.attendanceRate ?? 101) ||
      firstClass.className.localeCompare(secondClass.className),
  );
}
