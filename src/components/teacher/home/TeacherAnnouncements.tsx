"use client";

import { useState } from "react";
import { AnnouncementDetailDialog } from "@/components/announcements/AnnouncementDetailDialog";
import {
  Caption,
  RowButton,
  RowList,
  SectionTitle,
  TextButton,
} from "@/components/foundations";
import type { SchoolAnnouncementItem } from "@/features/announcements/types";
import { formatShortDate } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";

const PREVIEW_COUNT = 3;

interface TeacherAnnouncementsProps {
  announcements: SchoolAnnouncementItem[];
}

export function TeacherAnnouncements({
  announcements,
}: TeacherAnnouncementsProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.teacher.home;
  const [isShowingAll, setIsShowingAll] = useState(false);
  const [openAnnouncement, setOpenAnnouncement] =
    useState<SchoolAnnouncementItem | null>(null);

  const visibleAnnouncements = isShowingAll
    ? announcements
    : announcements.slice(0, PREVIEW_COUNT);

  return (
    <section className="space-y-5">
      <div className="flex items-baseline justify-between gap-4">
        <SectionTitle>{copy.announcementsTitle}</SectionTitle>

        {announcements.length > PREVIEW_COUNT ? (
          <TextButton onClick={() => setIsShowingAll((isAll) => !isAll)}>
            {isShowingAll
              ? copy.showLess
              : copy.showAll.replace("{count}", String(announcements.length))}
          </TextButton>
        ) : null}
      </div>

      {announcements.length === 0 ? (
        <Caption className="block border-y border-border-default py-4">
          {dictionary.announcements.emptyDescription}
        </Caption>
      ) : (
        <RowList>
          {visibleAnnouncements.map((announcement) => (
            <li key={announcement.id}>
              <RowButton onClick={() => setOpenAnnouncement(announcement)}>
                <span className="min-w-0 flex-1">
                  <Caption tone="primary" emphasis className="block truncate">
                    {announcement.title}
                  </Caption>

                  <Caption className="block truncate">
                    {announcement.content}
                  </Caption>
                </span>

                <Caption className="shrink-0 self-start">
                  {formatShortDate(announcement.createdAt, locale)}
                </Caption>
              </RowButton>
            </li>
          ))}
        </RowList>
      )}

      <AnnouncementDetailDialog
        announcement={openAnnouncement}
        onClose={() => setOpenAnnouncement(null)}
      />
    </section>
  );
}
