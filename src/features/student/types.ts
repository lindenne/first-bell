import type { AttachmentItem } from "@/components/media/types";

export const STUDENT_TASKS_TABS = ["tasks", "exams"] as const;

export type StudentTasksTab = (typeof STUDENT_TASKS_TABS)[number];

export type StudentAssignmentStatus = "pending" | "submitted" | "graded";

export interface StudentSubjectCardItem {
  classSubjectId: string;
  subjectName: string;
  subjectCode: string;
  teacherName: string;
  pendingCount: number;
  materialCount: number;
}

export interface StudentTaskSummary {
  assignmentId: string;
  classSubjectId: string;
  subjectName: string;
  subjectCode: string;
  title: string;
  dueAt: Date | null;
  maxScore: number;
  status: StudentAssignmentStatus;
  score: number | null;
}

export interface StudentClassOverview {
  studentName: string;
  studentUsername: string;
  academicYearName: string;
  className: string;
  gradeLevel: number;
  homeroomTeacherName: string | null;
  subjects: StudentSubjectCardItem[];
  upcomingTasks: StudentTaskSummary[];
}

export interface StudentPostItem {
  id: string;
  type: "announcement" | "material";
  title: string;
  content: string;
  videoUrl: string | null;
  attachments: AttachmentItem[];
  authorName: string;
  createdAt: Date;
}

export interface StudentSubjectDetail {
  classSubjectId: string;
  className: string;
  subjectName: string;
  subjectCode: string;
  teacherName: string;
  posts: StudentPostItem[];
  assignments: StudentTaskSummary[];
}

export interface StudentAssignmentDetail {
  assignmentId: string;
  classSubjectId: string;
  className: string;
  subjectName: string;
  subjectCode: string;
  teacherName: string;
  title: string;
  description: string;
  videoUrl: string | null;
  assignmentAttachments: AttachmentItem[];
  dueAt: Date | null;
  maxScore: number;
  status: StudentAssignmentStatus;
  answerText: string | null;
  attachments: AttachmentItem[];
  submittedAt: Date | null;
  score: number | null;
  feedback: string | null;
}
