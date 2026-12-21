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

export interface AdminAttendanceClassSummary {
  classId: string;
  className: string;
  gradeLevel: number;
  homeroomTeacherName: string | null;
  sessionCount: number;
  presentCount: number;
  sickCount: number;
  excusedCount: number;
  absentCount: number;
  attendanceRate: number | null;
  flaggedStudentCount: number;
}

export interface AdminAttendanceStudentRow {
  studentId: string;
  studentName: string;
  studentUsername: string;
  classId: string;
  className: string;
  presentCount: number;
  sickCount: number;
  excusedCount: number;
  absentCount: number;
  totalSessions: number;
  attendanceRate: number | null;
}

export interface AdminAttendanceSessionLog {
  sessionId: string;
  sessionDate: string;
  classId: string;
  className: string;
  subjectCode: string;
  subjectName: string;
  teacherName: string;
  topicNote: string | null;
  presentCount: number;
  sickCount: number;
  excusedCount: number;
  absentCount: number;
}

export interface AdminAttendanceOverview {
  month: string;
  availableMonths: string[];
  classSummaries: AdminAttendanceClassSummary[];
  studentRows: AdminAttendanceStudentRow[];
  recentSessions: AdminAttendanceSessionLog[];
}
