"use client";

import type { ReactNode } from "react";
import {
  Caption,
  Copy,
  Dialog,
  DialogContent,
} from "@/components/foundations";
import { AttachmentList } from "@/components/media/AttachmentList";
import type { SchoolAnnouncementItem } from "@/features/announcements/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";

interface AnnouncementDetailDialogProps {
  announcement: SchoolAnnouncementItem | null;
  onClose: () => void;
  /** What the reader can do with it, shown below the message. */
  children?: ReactNode;
}

export function AnnouncementDetailDialog({
  announcement,
  onClose,
  children,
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
          <div className="space-y-5">
            <Caption className="block">
              {announcement.authorName},{" "}
              {formatShortDateTime(announcement.createdAt, locale)}
            </Caption>

            <Copy
              tone="primary"
              className="whitespace-pre-wrap wrap-break-word border-t border-border-default pt-4"
            >
              {announcement.content}
            </Copy>

            <AttachmentList
              attachments={announcement.attachments}
              showImagePreviews
            />

            {children}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
