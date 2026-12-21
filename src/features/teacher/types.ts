import type { AttachmentItem } from "@/components/media/types";

export interface TeacherClassCardItem {
  classSubjectId: string;
  className: string;
  gradeLevel: number;
  subjectName: string;
  subjectCode: string;
  studentCount: number;
  ungradedCount: number;
  latestAssignmentTitle: string | null;
}

export interface TeacherDeskOverview {
  teacherName: string;
  teacherUsername: string;
  academicYearName: string;
  assignedClasses: TeacherClassCardItem[];
}

export interface TeacherPostItem {
  id: string;
  type: "announcement" | "material";
  title: string;
  content: string;
  videoUrl: string | null;
  attachments: AttachmentItem[];
  commentCount: number;
  createdAt: Date;
}

export interface TeacherAssignmentSummary {
  assignmentId: string;
  title: string;
  dueAt: Date | null;
  maxScore: number;
  submittedCount: number;
  gradedCount: number;
  totalStudents: number;
}

export interface TeacherRosterStudent {
  studentId: string;
  username: string;
  fullName: string;
}

export interface TeacherGradebookCell {
  assignmentId: string;
  status: "missing" | "submitted" | "graded";
  score: number | null;
  maxScore: number;
}

export interface TeacherGradebookRow {
  studentId: string;
  username: string;
  fullName: string;
  cells: Record<string, TeacherGradebookCell>;
  gradedCount: number;
  missingCount: number;
  averageScore: number | null;
}

export interface TeacherClassDetail {
  classSubjectId: string;
  className: string;
  subjectName: string;
  subjectCode: string;
  posts: TeacherPostItem[];
  assignments: TeacherAssignmentSummary[];
  roster: TeacherRosterStudent[];
  gradebook: TeacherGradebookRow[];
}

export interface TeacherSubmissionRow {
  studentId: string;
  studentName: string;
  studentUsername: string;
  status: "missing" | "submitted" | "graded";
  answerText: string | null;
  attachments: AttachmentItem[];
  submittedAt: Date | null;
  score: number | null;
  feedback: string | null;
}

export interface TeacherAssignmentDetail {
  assignmentId: string;
  classSubjectId: string;
  className: string;
  subjectName: string;
  subjectCode: string;
  title: string;
  description: string;
  videoUrl: string | null;
  attachments: AttachmentItem[];
  dueAt: Date | null;
  maxScore: number;
  rows: TeacherSubmissionRow[];
}

export interface TeacherNavigation {
  teacherName: string;
  classes: Array<{
    classSubjectId: string;
    className: string;
    subjectName: string;
  }>;
  hasReports: boolean;
  newReportCount: number;
}

export const TEACHER_CLASS_TABS = [
  "assignments",
  "materials",
  "roster",
  "grades",
  "exams",
  "attendance",
] as const;

export type TeacherClassTab = (typeof TEACHER_CLASS_TABS)[number];
