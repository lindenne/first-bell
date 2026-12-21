"use client";

import {
  Badge,
  Body,
  Dialog,
  DialogContent,
  Divider,
  Mono,
  Muted,
} from "@/components/foundations";
import { AttachmentList } from "@/components/media/AttachmentList";
import type { SchoolAnnouncementItem } from "@/features/announcements/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { getAudienceTone } from "./audience-tone";

interface AnnouncementDetailDialogProps {
  announcement: SchoolAnnouncementItem | null;
  onClose: () => void;
}

export function AnnouncementDetailDialog({
  announcement,
  onClose,
}: AnnouncementDetailDialogProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.announcements;

  return (
    <Dialog
      open={announcement !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
    >
      <DialogContent
        size="lg"
        title={announcement?.title ?? copy.bannerTitle}
        closeLabel={dictionary.common.close}
      >
        {announcement ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {announcement.isPinned ? (
                <Badge tone="orange">{copy.pinnedBadge}</Badge>
              ) : null}

              <Badge tone={getAudienceTone(announcement.audience)}>
                {copy.audiences[announcement.audience]}
              </Badge>

              <Mono>{formatShortDateTime(announcement.createdAt, locale)}</Mono>
            </div>

            <Divider />

            <Body className="whitespace-pre-wrap">{announcement.content}</Body>

            {announcement.attachments.length > 0 ? (
              <AttachmentList
                attachments={announcement.attachments}
                showImagePreviews
              />
            ) : null}

            <Muted size="sm">{announcement.authorName}</Muted>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
