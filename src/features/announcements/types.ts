import type { AttachmentItem } from "@/components/media/types";
import type { AnnouncementAudienceValue } from "@/lib/access";

export type AnnouncementAudience = AnnouncementAudienceValue;

export interface SchoolAnnouncementItem {
  id: string;
  audience: AnnouncementAudience;
  title: string;
  content: string;
  isPinned: boolean;
  authorName: string;
  attachments: AttachmentItem[];
  createdAt: Date;
  updatedAt: Date;
}
