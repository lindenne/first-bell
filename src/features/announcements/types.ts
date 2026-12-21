import type { AttachmentItem } from "@/components/media/types";
import type { AnnouncementAudienceValue } from "@/lib/access";

export type AnnouncementAudience = AnnouncementAudienceValue;

export const ANNOUNCEMENT_AUDIENCES: AnnouncementAudience[] = [
  "all",
  "students",
  "teachers",
  "grade_7",
  "grade_8",
  "grade_9",
];

/** How many people each choice reaches. */
export type AudienceSizes = Record<AnnouncementAudience, number>;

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
