export type NotificationType =
  | "material_posted"
  | "assignment_posted"
  | "assignment_graded"
  | "assignment_due_soon"
  | "submission_received"
  | "report_received"
  | "report_followup"
  | "report_escalated"
  | "report_reminder"
  | "admin_notice"
  | "school_announcement"
  | "comment_received"
  | "attendance_absent"
  | "attendance_alert"
  | "exam_published"
  | "exam_graded"
  | "exam_locked";

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  href: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationFeedPayload {
  items: NotificationItem[];
  unreadCount: number;
  pushSupported: boolean;
  vapidPublicKey: string | null;
}

export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  href: string;
  dedupeKey?: string;
}
