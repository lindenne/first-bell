export type AttendanceStatus = "present" | "sick" | "excused" | "absent";

export type StatusCounts = Record<AttendanceStatus, number>;

export interface RollCallEntry {
  status: AttendanceStatus;
  note: string;
}

export interface RollCallDraft {
  topicNote: string;
  statuses: Record<string, RollCallEntry>;
}

export interface AttendanceRecordEntry {
  studentId: string;
  studentName: string;
  studentUsername: string;
  status: AttendanceStatus;
  note: string | null;
}

export interface AttendanceSessionSummary {
  sessionId: string;
  sessionDate: string;
  topicNote: string | null;
  presentCount: number;
  sickCount: number;
  excusedCount: number;
  absentCount: number;
}

export interface TeacherAttendanceSessionDetail {
  sessionId: string | null;
  classSubjectId: string;
  sessionDate: string;
  topicNote: string;
  entries: AttendanceRecordEntry[];
}

export interface StudentAttendanceRecapRow {
  studentId: string;
  studentName: string;
  studentUsername: string;
  presentCount: number;
  sickCount: number;
  excusedCount: number;
  absentCount: number;
  totalSessions: number;
  attendanceRate: number | null;
}

export interface TeacherClassAttendancePayload {
  classSubjectId: string;
  className: string;
  subjectCode: string;
  todayDate: string;
  month: string;
  availableMonths: string[];
  sessions: AttendanceSessionSummary[];
  recapRows: StudentAttendanceRecapRow[];
  recordsByDate: Record<
    string,
    {
      topicNote: string;
      statuses: Record<string, { status: AttendanceStatus; note: string }>;
    }
  >;
}

export interface StudentAttendanceHistoryItem {
  recordId: string;
  sessionDate: string;
  subjectName: string;
  subjectCode: string;
  status: AttendanceStatus;
  note: string | null;
  topicNote: string | null;
}

export interface StudentPersonalAttendanceSummary {
  month: string;
  presentCount: number;
  sickCount: number;
  excusedCount: number;
  absentCount: number;
  totalSessions: number;
  attendanceRate: number | null;
  recentHistory: StudentAttendanceHistoryItem[];
}

export interface AdminAttendanceStudentRow extends StudentAttendanceRecapRow {
  classId: string;
  className: string;
  /** Days with an unexcused absence, since one day can hold several lessons. */
  absentDays: number;
}

export interface AdminAttendanceClassRow {
  classId: string;
  className: string;
  gradeLevel: number;
  homeroomTeacherName: string | null;
  sessionCount: number;
  attendanceRate: number | null;
  oftenAbsentCount: number;
}

export interface AttendanceMonth {
  month: string;
  availableMonths: string[];
}

export interface AdminAttendancePage extends AttendanceMonth {
  attendanceRate: number | null;
  classes: AdminAttendanceClassRow[];
  oftenAbsent: AdminAttendanceStudentRow[];
}

export interface AdminAttendanceSession {
  sessionId: string;
  sessionDate: string;
  subjectName: string;
  teacherName: string;
  topicNote: string | null;
  /** Everyone who was not simply present. */
  exceptions: Array<{
    studentName: string;
    status: AttendanceStatus;
    note: string | null;
  }>;
}

export interface AdminClassAttendance extends AttendanceMonth {
  classId: string;
  className: string;
  homeroomTeacherName: string | null;
  attendanceRate: number | null;
  students: AdminAttendanceStudentRow[];
  sessions: AdminAttendanceSession[];
}
