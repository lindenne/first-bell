export type CommentTarget =
  | { postId: string; assignmentId?: undefined }
  | { assignmentId: string; postId?: undefined };

export interface ClassCommentItem {
  id: string;
  seq: number;
  authorId: string;
  authorName: string;
  authorRole: "admin" | "teacher" | "student";
  content: string;
  createdAt: string;
  updatedAt: string;
  isEdited: boolean;
  canEdit: boolean;
  canDelete: boolean;
}
