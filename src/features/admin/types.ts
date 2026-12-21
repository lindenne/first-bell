export interface AdminOverviewStats {
  activeTermName: string;
  totalClasses: number;
  totalSubjects: number;
  totalTeachers: number;
  totalStudents: number;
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
