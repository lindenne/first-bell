import type {
  AdminAttendanceStudentRow,
  TeacherClassAttendancePayload,
} from "@/features/attendance/types";
import { buildAttendanceCsv, buildAttendanceFileName } from "./attendance-csv";
import { downloadCsv } from "./csv-download";
import type { Dictionary } from "./i18n/types";

function getHeaders(dictionary: Dictionary) {
  const copy = dictionary.attendance;

  return {
    nis: "NIS",
    studentName: dictionary.teacher.studentColumn,
    className: dictionary.admin.classColumn,
    present: copy.statusPresent,
    sick: copy.statusSick,
    excused: copy.statusExcused,
    absent: copy.statusAbsent,
    totalSessions: copy.sessionsRecordedLabel,
    attendanceRate: copy.attendanceRateColumn,
  };
}

export function downloadAttendanceCsv(
  attendance: TeacherClassAttendancePayload,
  dictionary: Dictionary,
): void {
  downloadCsv(
    buildAttendanceCsv({
      rows: attendance.recapRows,
      headers: getHeaders(dictionary),
    }),
    buildAttendanceFileName(
      `${attendance.className}_${attendance.subjectCode}`,
      attendance.month,
    ),
  );
}

/** All lessons together, for one class or the whole school. */
export function downloadStudentAttendanceCsv(
  students: AdminAttendanceStudentRow[],
  scopeName: string,
  month: string,
  dictionary: Dictionary,
): void {
  downloadCsv(
    buildAttendanceCsv({
      rows: students,
      includeClassColumn: true,
      headers: getHeaders(dictionary),
    }),
    buildAttendanceFileName(scopeName, month),
  );
}
