import { describe, expect, it } from "vitest";
import {
  buildAttendanceCsv,
  buildAttendanceFileName,
} from "@/lib/attendance-csv";

describe("Attendance CSV export", () => {
  it("sanitizes filenames and prefixes UTF8 BOM", () => {
    expect(buildAttendanceFileName("7A / MATH", "2026-12")).toBe(
      "Absensi_7A_MATH_2026-12.csv",
    );

    const csvOutput = buildAttendanceCsv({
      rows: [
        {
          studentId: "student-1",
          studentName: "=CMD('calc')",
          studentUsername: "260714",
          className: "7A",
          presentCount: 9,
          sickCount: 1,
          excusedCount: 0,
          absentCount: 0,
          totalSessions: 10,
          attendanceRate: 90,
        },
      ],
      includeClassColumn: true,
      headers: {
        nis: "NIS",
        studentName: "Student",
        className: "Class",
        present: "Present",
        sick: "Sick",
        excused: "Excused",
        absent: "Absent",
        totalSessions: "Sessions",
        attendanceRate: "Rate",
      },
    });

    expect(csvOutput.startsWith("\uFEFF")).toBe(true);
    expect(csvOutput).toContain("'=CMD('calc')");
    expect(csvOutput).toContain("260714,'=CMD('calc'),7A,9,1,0,0,10,90%");
  });
});
