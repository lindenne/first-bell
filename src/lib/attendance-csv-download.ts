import type { TeacherClassAttendancePayload } from "@/features/attendance/types";
import { buildAttendanceCsv, buildAttendanceFileName } from "./attendance-csv";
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
  const downloadUrl = URL.createObjectURL(
    new Blob([csvContent], { type: "text/csv;charset=utf-8;" }),
  );
  const downloadLink = document.createElement("a");

  downloadLink.href = downloadUrl;
  downloadLink.download = buildAttendanceFileName(
    `${attendance.className}_${attendance.subjectCode}`,
    attendance.month,
  );
  document.body.appendChild(downloadLink);
  downloadLink.click();
  downloadLink.remove();
  URL.revokeObjectURL(downloadUrl);
}
