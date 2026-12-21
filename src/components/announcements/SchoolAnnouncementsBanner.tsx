"use client";

import { ChevronRight, Megaphone, Paperclip } from "lucide-react";
import { useState } from "react";
import {
  Badge,
  Body,
  Button,
  Card,
  CardTitle,
  Dialog,
  DialogContent,
  Divider,
  InsetPanel,
  Mono,
  Muted,
  SectionTitle,
} from "@/components/foundations";
import { AttachmentList } from "@/components/media/AttachmentList";
import type {
  AnnouncementAudience,
  SchoolAnnouncementItem,
} from "@/features/announcements/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";

interface SchoolAnnouncementsBannerProps {
  announcements: SchoolAnnouncementItem[];
}

function getAudienceTone(audience: AnnouncementAudience) {
  if (audience === "all") {
    return "orange" as const;
  }

  if (audience === "teachers") {
    return "blue" as const;
  }

  return "green" as const;
}

export function SchoolAnnouncementsBanner({
  announcements,
}: SchoolAnnouncementsBannerProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.announcements;

  const [selectedItem, setSelectedItem] =
    useState<SchoolAnnouncementItem | null>(null);
  const [isAllOpen, setIsAllOpen] = useState(false);

  if (announcements.length === 0) {
    return null;
  }

  const visibleItems = announcements.slice(0, 2);

  function renderAnnouncementRow(item: SchoolAnnouncementItem) {
    return (
      <InsetPanel
        key={item.id}
        className="flex items-start justify-between gap-3"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {item.isPinned ? (
              <Badge tone="orange">{copy.pinnedBadge}</Badge>
            ) : null}

            <Badge tone={getAudienceTone(item.audience)}>
              {copy.audiences[item.audience]}
            </Badge>

            {item.attachments.length > 0 ? (
              <Badge tone="blue" mono>
                <Paperclip className="mr-1 inline h-3 w-3" />
                {item.attachments.length}
              </Badge>
            ) : null}

            <Mono>{formatShortDateTime(item.createdAt, locale)}</Mono>
          </div>

          <CardTitle size="sm" className="truncate">
            {item.title}
          </CardTitle>

          <Muted size="sm" className="line-clamp-1">
            {item.content}
          </Muted>
        </div>

        <Button
          size="sm"
          variant="ghost"
          aria-label={dictionary.common.open}
          onClick={() => {
            setIsAllOpen(false);
            setSelectedItem(item);
          }}
        >
          <span className="hidden sm:inline">{dictionary.common.open}</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </InsetPanel>
    );
  }

  return (
    <section>
      <Card accentTone="blue" accentEdge="left" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 shrink-0 text-accent-blue" />
            <SectionTitle size="sm">{copy.bannerTitle}</SectionTitle>
          </div>

          {announcements.length > 2 ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setIsAllOpen(true)}
            >
              <span>
                {copy.viewAll} ({announcements.length})
              </span>
            </Button>
          ) : null}
        </div>

        <div className="space-y-2">{visibleItems.map(renderAnnouncementRow)}</div>
      </Card>

      <Dialog open={isAllOpen} onOpenChange={setIsAllOpen}>
        <DialogContent
          size="lg"
          title={copy.allDialogTitle}
          closeLabel={dictionary.common.close}
        >
          <div className="max-h-[65vh] space-y-2.5 overflow-y-auto pr-1">
            {announcements.map(renderAnnouncementRow)}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={selectedItem !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setSelectedItem(null);
          }
        }}
      >
        <DialogContent
          size="lg"
          title={selectedItem?.title ?? copy.bannerTitle}
          closeLabel={dictionary.common.close}
        >
          {selectedItem ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {selectedItem.isPinned ? (
                  <Badge tone="orange">{copy.pinnedBadge}</Badge>
                ) : null}

                <Badge tone={getAudienceTone(selectedItem.audience)}>
                  {copy.audiences[selectedItem.audience]}
                </Badge>

                <Mono>
                  {formatShortDateTime(selectedItem.createdAt, locale)}
                </Mono>
              </div>

              <Divider />

              <Body className="whitespace-pre-wrap">
                {selectedItem.content}
              </Body>

              {selectedItem.attachments.length > 0 ? (
                <AttachmentList
                  attachments={selectedItem.attachments}
                  showImagePreviews
                />
              ) : null}

              <Muted size="sm">{selectedItem.authorName}</Muted>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
