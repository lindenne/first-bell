import type { AttachmentItem } from "@/components/media/types";

export type ReportCategory =
  | "physical"
  | "verbal"
  | "cyber"
  | "exclusion"
  | "other";

export type ReportStatus = "new" | "in_review" | "resolved" | "dismissed";

export interface TrustedTeacherOption {
  id: string;
  fullName: string;
  isHomeroom: boolean;
  isCounselor: boolean;
}

export interface ReportMessageItem {
  id: string;
  senderRole: "student" | "staff";
  senderLabel: string;
  message: string;
  isInternalNote: boolean;
  createdAt: Date;
}

export interface StudentTrackedReport {
  id: string;
  category: ReportCategory;
  location: string;
  incidentDate: string | null;
  description: string;
  status: ReportStatus;
  recipientLabel: string;
  createdAt: Date;
  attachments: AttachmentItem[];
  messages: ReportMessageItem[];
}

export interface StaffReportListItem {
  id: string;
  category: ReportCategory;
  location: string;
  incidentDate: string | null;
  descriptionPreview: string;
  status: ReportStatus;
  routedToCounselor: boolean;
  assignedTeacherName: string | null;
  attachmentCount: number;
  messageCount: number;
  createdAt: Date;
}

export interface ReportCollaboratorItem {
  teacherId: string;
  fullName: string;
  isCounselor: boolean;
}

export interface StaffReportDetail {
  id: string;
  category: ReportCategory;
  location: string;
  incidentDate: string | null;
  description: string;
  status: ReportStatus;
  routedToCounselor: boolean;
  assignedTeacherId: string | null;
  assignedTeacherName: string | null;
  collaborators: ReportCollaboratorItem[];
  availableTeachers: ReportCollaboratorItem[];
  createdAt: Date;
  attachments: AttachmentItem[];
  messages: ReportMessageItem[];
}

export interface SubmitReportActionResult {
  ok: boolean;
  error?: string;
  reason?: "limit";
  trackingCode?: string;
}

export interface LookupReportActionResult {
  ok: boolean;
  error?: string;
  reason?: "limit";
  report?: StudentTrackedReport;
}
