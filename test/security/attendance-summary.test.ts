import { describe, expect, it } from "vitest";
import {
  groupStatusTotals,
  sortByAttendance,
} from "@/features/attendance/attendance-summary";
import type { AdminAttendanceClassRow } from "@/features/attendance/types";

function buildClass(
  className: string,
  attendanceRate: number | null,
): AdminAttendanceClassRow {
  return {
    classId: className,
    className,
    gradeLevel: 7,
    homeroomTeacherName: null,
    sessionCount: 1,
    attendanceRate,
    oftenAbsentCount: 0,
  };
}

describe("attendance of a month", () => {
  it("keeps lessons and days apart, because one day has several lessons", () => {
    const attendance = groupStatusTotals([
      { studentId: "bima", status: "present", lessonCount: 20, dayCount: 6 },
      { studentId: "bima", status: "absent", lessonCount: 4, dayCount: 1 },
    ]).get("bima");

    expect(attendance?.counts).toEqual({
      present: 20,
      sick: 0,
      excused: 0,
      absent: 4,
    });
    expect(attendance?.absentDays).toBe(1);
  });

  it("puts the lowest class first and classes without attendance last", () => {
    const sorted = sortByAttendance([
      buildClass("7A", 96),
      buildClass("7B", null),
      buildClass("7C", 81),
      buildClass("7D", 96),
    ]);

    expect(sorted.map((row) => row.className)).toEqual([
      "7C",
      "7A",
      "7D",
      "7B",
    ]);
  });
});
