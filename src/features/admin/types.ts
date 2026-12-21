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
  | "doubleBooked"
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
  /** Teachers whose timetable has two classes at the same time. */
  doubleBookedTeachers: string[];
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

export type GuideStepKind =
  | "year"
  | "subjects"
  | "classes"
  | "teachers"
  | "students"
  | "lessons"
  | "timetable";

export interface GuideStep {
  kind: GuideStepKind;
  isDone: boolean;
}

export interface AdminHomeData {
  academicYearName: string | null;
  todayLessons: AdminTodayLesson[];
  checks: SetupCheck[];
  guideSteps: GuideStep[];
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
  homeroomTeacherName: string | null;
  studentCount: number;
  subjectCount: number;
}

export interface AdminYearOption {
  id: string;
  name: string;
  isActive: boolean;
}

export interface AdminClassesPage {
  years: AdminYearOption[];
  selectedYear: AdminYearOption | null;
  totalSubjects: number;
  classes: AdminClassRow[];
}

export interface AdminSubjectRow {
  id: string;
  code: string;
  name: string;
  /** Classes of the current school year. */
  classCount: number;
  canDelete: boolean;
}

export type UserRole = "admin" | "teacher" | "student";

export interface AdminUserRow {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  isCounselor: boolean;
  isActive: boolean;
  /** The student's class this school year. */
  className: string | null;
  homeroomClassNames: string[];
  lessonCount: number;
}

export interface AdminOption {
  id: string;
  name: string;
}

export interface AdminLesson {
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  teacherId: string;
  teacherName: string;
}

export interface AdminUserDetail extends AdminUserRow {
  classId: string | null;
  isSelf: boolean;
  classes: AdminOption[];
  subjects: AdminOption[];
  /** Active teachers who could take over a lesson. */
  otherTeachers: AdminOption[];
  /** Every lesson this school year, so a new teacher can see who has it now. */
  lessons: AdminLesson[];
}

export interface AdminAcademicYearRow {
  id: string;
  name: string;
  isActive: boolean;
  classCount: number;
  studentCount: number;
  canDelete: boolean;
}

export interface AdminTeacherOption {
  id: string;
  fullName: string;
  isActive: boolean;
  homeroomClassNames: string[];
}

export interface AdminClassSubject {
  subjectId: string;
  subjectName: string;
  teacherId: string | null;
  isScheduled: boolean;
  /** Has tasks, grades, exams, materials or attendance, so it has to stay. */
  isUsed: boolean;
}

export interface AdminStudentOption {
  id: string;
  username: string;
  fullName: string;
  className: string | null;
}

export interface AdminOtherClass {
  id: string;
  name: string;
  teacherBySubject: Record<string, string>;
}

export interface AdminClassDetail {
  id: string;
  name: string;
  gradeLevel: number;
  academicYearName: string;
  homeroomTeacherId: string | null;
  subjects: AdminClassSubject[];
  students: AdminStudentOption[];
  otherStudents: AdminStudentOption[];
  teachers: AdminTeacherOption[];
  otherClasses: AdminOtherClass[];
}

export type ImportKind = "student" | "teacher";

export type ImportProblem =
  | "missingName"
  | "duplicate"
  | "otherRole"
  | "shortPassword"
  | "unknownClass"
  | "unknownSubject"
  | "subjectWithoutClass"
  | "classWithoutSubject";

export interface ImportSnapshot {
  users: Array<{ id: string; username: string; role: UserRole }>;
  classes: AdminOption[];
  subjects: Array<{ id: string; code: string; name: string }>;
  classIdByStudentId: Record<string, string>;
  lessons: AdminLesson[];
}

export interface ImportRow {
  lineNumber: number;
  username: string;
  fullName: string;
  status: "new" | "changed" | "unchanged" | "problem";
  problem: ImportProblem | null;
  /** What the problem is about, such as the class name nobody made yet. */
  problemValue: string;
  classNames: string[];
  subjectName: string | null;
  movedFrom: string | null;
  replacedTeachers: string[];
}

export interface ImportPlanRow extends ImportRow {
  userId: string | null;
  password: string | null;
  classIds: string[];
  subjectId: string | null;
}

export interface ImportPreviewResult {
  ok: boolean;
  error?: string;
  rows?: ImportRow[];
}

export interface ImportCredential {
  username: string;
  fullName: string;
  className: string;
  password: string;
}

export interface ImportRunResult {
  ok: boolean;
  error?: string;
  createdCount?: number;
  changedCount?: number;
  skippedCount?: number;
  credentials?: ImportCredential[];
}
