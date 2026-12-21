"use client";

import { useState } from "react";
import { AnnouncementDetailDialog } from "@/components/announcements/AnnouncementDetailDialog";
import {
  Button,
  Caption,
  Dialog,
  DialogContent,
  FilterRow,
  Input,
  Notice,
  PageHeader,
  RowButton,
  RowList,
} from "@/components/foundations";
import {
  ANNOUNCEMENT_AUDIENCES,
  type AnnouncementAudience,
  type AudienceSizes,
  type SchoolAnnouncementItem,
} from "@/features/announcements/types";
import { formatShortDate } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { AnnouncementControls } from "./AnnouncementControls";
import { AnnouncementForm } from "./AnnouncementForm";

const SEARCH_FROM = 10;
const PAGE_SIZE = 30;

interface AdminAnnouncementsProps {
  announcements: SchoolAnnouncementItem[];
  audienceSizes: AudienceSizes;
}

type AudienceFilter = "any" | AnnouncementAudience;

type OpenPanel =
  | { kind: "create" }
  | { kind: "read" | "edit"; announcementId: string };

export function AdminAnnouncements({
  announcements,
  audienceSizes,
}: AdminAnnouncementsProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.announcements;
  const [audienceFilter, setAudienceFilter] = useState<AudienceFilter>("any");
  const [searchQuery, setSearchQuery] = useState("");
  const [shownCount, setShownCount] = useState(PAGE_SIZE);
  const [openPanel, setOpenPanel] = useState<OpenPanel | null>(null);

  const openAnnouncement =
    openPanel && openPanel.kind !== "create"
      ? announcements.find((item) => item.id === openPanel.announcementId)
      : undefined;
  const searchText = searchQuery.trim().toLowerCase();
  const matches = announcements.filter(
    (item) =>
      (audienceFilter === "any" || item.audience === audienceFilter) &&
      `${item.title} ${item.content}`.toLowerCase().includes(searchText),
  );

  function describe(item: SchoolAnnouncementItem): string {
    const audience = copy.audiences[item.audience];

    return item.isPinned ? `${audience}, ${copy.pinned}` : audience;
  }

  return (
    <div className="space-y-10">
      <PageHeader title={dictionary.admin.announcements}>
        <Button onClick={() => setOpenPanel({ kind: "create" })}>
          {copy.newButton}
        </Button>
      </PageHeader>

      {announcements.length === 0 ? (
        <Notice>{copy.emptyDescription}</Notice>
      ) : (
        <div className="space-y-6">
          {announcements.length >= SEARCH_FROM ? (
            <Input
              type="search"
              aria-label={copy.searchPlaceholder}
              placeholder={copy.searchPlaceholder}
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              className="sm:max-w-sm"
            />
          ) : null}

          <FilterRow
            label={copy.audienceLabel}
            options={[
              {
                value: "any",
                label: dictionary.common.all,
                count: announcements.length,
              },
              ...ANNOUNCEMENT_AUDIENCES.map((audience) => ({
                value: audience,
                label: copy.audiences[audience],
                count: announcements.filter(
                  (item) => item.audience === audience,
                ).length,
              })),
            ]}
            value={audienceFilter}
            onChange={setAudienceFilter}
          />

          {matches.length === 0 ? (
            <Notice>{copy.noMatch}</Notice>
          ) : (
            <RowList>
              {matches.slice(0, shownCount).map((item) => (
                <li key={item.id}>
                  <RowButton
                    onClick={() =>
                      setOpenPanel({ kind: "read", announcementId: item.id })
                    }
                  >
                    <span className="min-w-0 flex-1">
                      <Caption tone="primary" emphasis className="block truncate">
                        {item.title}
                      </Caption>

                      <Caption className="block truncate">
                        {item.content}
                      </Caption>

                      <Caption className="block">{describe(item)}</Caption>
                    </span>

                    <Caption className="shrink-0 self-start">
                      {formatShortDate(item.createdAt, locale)}
                    </Caption>
                  </RowButton>
                </li>
              ))}
            </RowList>
          )}

          {matches.length > shownCount ? (
            <Button
              variant="secondary"
              onClick={() => setShownCount((count) => count + PAGE_SIZE)}
            >
              {fillCopy(dictionary.admin.people.showMore, {
                count: matches.length - shownCount,
              })}
            </Button>
          ) : null}
        </div>
      )}

      <AnnouncementDetailDialog
        announcement={
          openPanel?.kind === "read" ? (openAnnouncement ?? null) : null
        }
        onClose={() => setOpenPanel(null)}
      >
        {openAnnouncement ? (
          <AnnouncementControls
            announcement={openAnnouncement}
            onEdit={() =>
              setOpenPanel({
                kind: "edit",
                announcementId: openAnnouncement.id,
              })
            }
            onDeleted={() => setOpenPanel(null)}
          />
        ) : null}
      </AnnouncementDetailDialog>

      <Dialog
        open={
          openPanel?.kind === "create" ||
          (openPanel?.kind === "edit" && openAnnouncement !== undefined)
        }
        onOpenChange={(shouldOpen) => {
          if (!shouldOpen) {
            setOpenPanel(null);
          }
        }}
      >
        <DialogContent
          size="lg"
          title={openPanel?.kind === "edit" ? copy.editTitle : copy.newButton}
          closeLabel={dictionary.common.close}
        >
          <AnnouncementForm
            announcement={openAnnouncement}
            audienceSizes={audienceSizes}
            onDone={() => setOpenPanel(null)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
