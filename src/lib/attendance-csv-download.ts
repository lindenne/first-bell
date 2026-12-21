import type { TeacherClassAttendancePayload } from "@/features/attendance/types";
import { buildAttendanceCsv, buildAttendanceFileName } from "./attendance-csv";
import { downloadCsv } from "./csv-download";
import type { Dictionary } from "./i18n/types";

export function downloadAttendanceCsv(
  attendance: TeacherClassAttendancePayload,
  dictionary: Dictionary,
): void {
  const copy = dictionary.attendance;
  const csvContent = buildAttendanceCsv({
    rows: attendance.recapRows,
    headers: {
      nis: "NIS",
      studentName: dictionary.teacher.studentColumn,
      present: copy.statusPresent,
      sick: copy.statusSick,
      excused: copy.statusExcused,
      absent: copy.statusAbsent,
      totalSessions: copy.sessionsRecordedLabel,
      attendanceRate: copy.attendanceRateColumn,
    },
  });

  downloadCsv(
    csvContent,
    buildAttendanceFileName(
      `${attendance.className}_${attendance.subjectCode}`,
      attendance.month,
    ),
  );
}
