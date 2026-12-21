import type { ScheduleSlotItem } from "@/features/schedule/types";

export interface AdminTodayLesson extends ScheduleSlotItem {
  hasAttendance: boolean;
}

export type SetupCheckKind =
  | "noActiveYear"
  | "noCounselor"
  | "noHomeroom"
  | "noSubjects"
  | "noStudents"
  | "inactiveTeacher"
  | "noTimetable"
  | "noClass";

export interface SetupCheck {
  kind: SetupCheckKind;
  names: string[];
}

export interface SetupSnapshot {
  hasActiveYear: boolean;
  hasCounselor: boolean;
  studentsWithoutClass: string[];
  classes: Array<{
    name: string;
    hasHomeroomTeacher: boolean;
    studentCount: number;
    lessons: Array<{
      subjectName: string;
      hasActiveTeacher: boolean;
      isScheduled: boolean;
    }>;
  }>;
}

export interface AdminHomeData {
  academicYearName: string | null;
  todayLessons: AdminTodayLesson[];
  checks: SetupCheck[];
  totals: {
    classes: number;
    students: number;
    teachers: number;
    subjects: number;
  };
}

export interface AdminClassRow {
  id: string;
  name: string;
  gradeLevel: number;
  academicYearName: string;
  homeroomTeacherName: string | null;
  studentCount: number;
  mappedSubjectsCount: number;
  totalSubjectsCount: number;
}

export interface AdminSubjectRow {
  id: string;
  code: string;
  name: string;
  assignedClassesCount: number;
}

export interface AdminUserRow {
  id: string;
  username: string;
  fullName: string;
  role: "admin" | "teacher" | "student";
  isCounselor: boolean;
  isActive: boolean;
}

export interface AdminAcademicYearRow {
  id: string;
  name: string;
  isActive: boolean;
  classCount: number;
}

export interface AdminOptionUser {
  id: string;
  username: string;
  fullName: string;
}

export interface AdminClassSubjectRow {
  id: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  teacherId: string;
  teacherName: string;
}

export interface AdminClassDetail {
  id: string;
  name: string;
  gradeLevel: number;
  academicYearName: string;
  homeroomTeacherId: string | null;
  mappedSubjects: AdminClassSubjectRow[];
  enrolledStudents: AdminOptionUser[];
  availableStudents: AdminOptionUser[];
  allTeachers: AdminOptionUser[];
  allSubjects: Array<{ id: string; code: string; name: string }>;
}

export interface CsvImportActionResult {
  ok: boolean;
  error?: string;
  createdCount?: number;
  enrolledCount?: number;
  skippedCount?: number;
  warnings?: string[];
}
