"use client";

import { Pencil, Pin, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  Badge,
  Body,
  Button,
  Card,
  CardTitle,
  Checkbox,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  EmptyState,
  FilePicker,
  FilterPills,
  FormField,
  FormMessage,
  Input,
  Kicker,
  Label,
  Mono,
  PageTitle,
  Textarea,
} from "@/components/foundations";
import { AttachmentList } from "@/components/media/AttachmentList";
import {
  createSchoolAnnouncementAction,
  deleteSchoolAnnouncementAction,
  togglePinSchoolAnnouncementAction,
  updateSchoolAnnouncementAction,
} from "@/features/announcements/actions";
import type {
  AnnouncementAudience,
  SchoolAnnouncementItem,
} from "@/features/announcements/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { uploadFiles } from "@/lib/upload-client";

interface AdminAnnouncementsViewProps {
  announcements: SchoolAnnouncementItem[];
}

type AudienceFilter = "all_items" | AnnouncementAudience;

function getAudienceTone(audience: AnnouncementAudience) {
  if (audience === "all") {
    return "orange" as const;
  }

  if (audience === "teachers") {
    return "blue" as const;
  }

  return "green" as const;
}

export function AdminAnnouncementsView({
  announcements,
}: AdminAnnouncementsViewProps) {
  const router = useRouter();
  const { locale, dictionary } = useLocale();
  const copy = dictionary.announcements;

  const [audienceFilter, setAudienceFilter] =
    useState<AudienceFilter>("all_items");
  const [searchQuery, setSearchQuery] = useState("");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newAudience, setNewAudience] = useState<AnnouncementAudience>("all");
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newIsPinned, setNewIsPinned] = useState(false);
  const [newFiles, setNewFiles] = useState<File[]>([]);

  const [editingItem, setEditingItem] = useState<SchoolAnnouncementItem | null>(
    null,
  );
  const [editAudience, setEditAudience] = useState<AnnouncementAudience>("all");
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editIsPinned, setEditIsPinned] = useState(false);
  const [editFiles, setEditFiles] = useState<File[]>([]);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const audienceFormOptions: Array<{
    value: AnnouncementAudience;
    label: string;
  }> = [
    { value: "all", label: copy.audiences.all },
    { value: "students", label: copy.audiences.students },
    { value: "teachers", label: copy.audiences.teachers },
    { value: "grade_7", label: copy.audiences.grade_7 },
    { value: "grade_8", label: copy.audiences.grade_8 },
    { value: "grade_9", label: copy.audiences.grade_9 },
  ];

  const filterOptions: Array<{ value: AudienceFilter; label: string }> = [
    {
      value: "all_items",
      label: `${dictionary.common.all} (${announcements.length})`,
    },
    ...audienceFormOptions.map((option) => ({
      value: option.value,
      label: option.label,
    })),
  ];

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredAnnouncements = announcements.filter((item) => {
    const matchesAudience =
      audienceFilter === "all_items" || item.audience === audienceFilter;
    const matchesQuery =
      normalizedQuery.length === 0 ||
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.content.toLowerCase().includes(normalizedQuery);

    return matchesAudience && matchesQuery;
  });

  function openEditDialog(item: SchoolAnnouncementItem) {
    setEditingItem(item);
    setEditAudience(item.audience);
    setEditTitle(item.title);
    setEditContent(item.content);
    setEditIsPinned(item.isPinned);
    setEditFiles([]);
    setErrorMessage(null);
  }

  function handleCreate(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      let uploadedIds: string[] = [];

      if (newFiles.length > 0) {
        const uploadResult = await uploadFiles(newFiles);
        if (uploadResult.error) {
          setErrorMessage(uploadResult.error);

          return;
        }
        uploadedIds = uploadResult.attachmentIds;
      }

      const result = await createSchoolAnnouncementAction({
        audience: newAudience,
        title: newTitle,
        content: newContent,
        isPinned: newIsPinned,
        attachmentIds: uploadedIds,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to publish announcement.");

        return;
      }

      setNewAudience("all");
      setNewTitle("");
      setNewContent("");
      setNewIsPinned(false);
      setNewFiles([]);
      setIsCreateOpen(false);
      router.refresh();
    });
  }

  function handleUpdate(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingItem) {
      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      let uploadedIds: string[] = [];

      if (editFiles.length > 0) {
        const uploadResult = await uploadFiles(editFiles);
        if (uploadResult.error) {
          setErrorMessage(uploadResult.error);

          return;
        }
        uploadedIds = uploadResult.attachmentIds;
      }

      const result = await updateSchoolAnnouncementAction({
        announcementId: editingItem.id,
        audience: editAudience,
        title: editTitle,
        content: editContent,
        isPinned: editIsPinned,
        attachmentIds: uploadedIds,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to update announcement.");

        return;
      }

      setEditingItem(null);
      setEditFiles([]);
      router.refresh();
    });
  }

  function handleTogglePin(announcementId: string) {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await togglePinSchoolAnnouncementAction(announcementId);
      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to update pin status.");

        return;
      }

      router.refresh();
    });
  }

  function handleDelete(announcementId: string) {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await deleteSchoolAnnouncementAction(announcementId);
      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to delete announcement.");

        return;
      }

      if (editingItem?.id === announcementId) {
        setEditingItem(null);
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-default pb-5">
        <div className="space-y-1">
          <Kicker>{dictionary.admin.kicker}</Kicker>
          <PageTitle>{copy.pageTitle}</PageTitle>
        </div>

        <Dialog
          open={isCreateOpen}
          onOpenChange={(open) => {
            setIsCreateOpen(open);
            setErrorMessage(null);
          }}
        >
          <DialogTrigger asChild>
            <Button variant="accent" size="sm">
              <Plus className="h-3.5 w-3.5" />
              <span>{copy.newButton}</span>
            </Button>
          </DialogTrigger>

          <DialogContent
            size="lg"
            title={copy.newButton}
            closeLabel={dictionary.common.close}
          >
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="block">{copy.audienceLabel}</Label>

                <FilterPills
                  contained
                  options={audienceFormOptions}
                  value={newAudience}
                  onChange={setNewAudience}
                />
              </div>

              <FormField id="announcement-title" label={copy.titleLabel}>
                <Input
                  id="announcement-title"
                  required
                  value={newTitle}
                  onChange={(event) => setNewTitle(event.target.value)}
                  placeholder={copy.titlePlaceholder}
                />
              </FormField>

              <FormField id="announcement-content" label={copy.contentLabel}>
                <Textarea
                  id="announcement-content"
                  required
                  rows={4}
                  value={newContent}
                  onChange={(event) => setNewContent(event.target.value)}
                  placeholder={copy.contentPlaceholder}
                />
              </FormField>

              <FilePicker
                id="announcement-files"
                label={copy.attachmentsLabel}
                hint={copy.attachmentsHint}
                accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
                multiple
                fileNames={newFiles.map((fileItem) => fileItem.name)}
                onFilesSelected={setNewFiles}
              />

              <Checkbox
                id="announcement-pin"
                checked={newIsPinned}
                onChange={setNewIsPinned}
                label={copy.pinLabel}
              />

              {errorMessage ? (
                <FormMessage tone="error">{errorMessage}</FormMessage>
              ) : null}

              <div className="flex justify-end gap-2 pt-1">
                <DialogClose asChild>
                  <Button variant="secondary" size="sm">
                    {dictionary.common.cancel}
                  </Button>
                </DialogClose>

                <Button
                  type="submit"
                  variant="accent"
                  size="sm"
                  disabled={isPending}
                >
                  {isPending ? dictionary.common.loading : copy.publishAction}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </header>

      {errorMessage && !isCreateOpen && !editingItem ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}

      {announcements.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <FilterPills
            contained
            options={filterOptions}
            value={audienceFilter}
            onChange={setAudienceFilter}
          />

          <Input
            type="search"
            compact
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={copy.searchPlaceholder}
            className="w-full sm:w-64"
          />
        </div>
      ) : null}

      {filteredAnnouncements.length === 0 ? (
        <EmptyState
          title={copy.emptyTitle}
          description={copy.emptyDescription}
        />
      ) : (
        <div className="space-y-3">
          {filteredAnnouncements.map((item) => (
            <Card
              key={item.id}
              accentTone={item.isPinned ? "orange" : "blue"}
              accentEdge="left"
              className="space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {item.isPinned ? (
                    <Badge tone="orange">{copy.pinnedBadge}</Badge>
                  ) : null}

                  <Badge tone={getAudienceTone(item.audience)}>
                    {copy.audiences[item.audience]}
                  </Badge>

                  <Mono>{formatShortDateTime(item.createdAt, locale)}</Mono>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={isPending}
                    onClick={() => handleTogglePin(item.id)}
                  >
                    <Pin className="h-3.5 w-3.5" />
                    <span>
                      {item.isPinned ? copy.unpinAction : copy.pinAction}
                    </span>
                  </Button>

                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={isPending}
                    onClick={() => openEditDialog(item)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>{dictionary.teacher.editPost}</span>
                  </Button>

                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={isPending}
                    onClick={() => handleDelete(item.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{dictionary.teacher.deletePost}</span>
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <CardTitle>{item.title}</CardTitle>
                <Body className="whitespace-pre-wrap">{item.content}</Body>
              </div>

              {item.attachments.length > 0 ? (
                <AttachmentList attachments={item.attachments} />
              ) : null}
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={editingItem !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditingItem(null);
            setErrorMessage(null);
          }
        }}
      >
        <DialogContent
          size="lg"
          title={copy.editTitle}
          closeLabel={dictionary.common.close}
        >
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="block">{copy.audienceLabel}</Label>

              <FilterPills
                contained
                options={audienceFormOptions}
                value={editAudience}
                onChange={setEditAudience}
              />
            </div>

            <FormField id="edit-announcement-title" label={copy.titleLabel}>
              <Input
                id="edit-announcement-title"
                required
                value={editTitle}
                onChange={(event) => setEditTitle(event.target.value)}
              />
            </FormField>

            <FormField id="edit-announcement-content" label={copy.contentLabel}>
              <Textarea
                id="edit-announcement-content"
                required
                rows={4}
                value={editContent}
                onChange={(event) => setEditContent(event.target.value)}
              />
            </FormField>

            {editingItem && editingItem.attachments.length > 0 ? (
              <AttachmentList
                attachments={editingItem.attachments}
                showImagePreviews={false}
              />
            ) : null}

            <FilePicker
              id="edit-announcement-files"
              label={copy.attachmentsLabel}
              hint={copy.attachmentsHint}
              accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
              multiple
              fileNames={editFiles.map((fileItem) => fileItem.name)}
              onFilesSelected={setEditFiles}
            />

            <Checkbox
              id="edit-announcement-pin"
              checked={editIsPinned}
              onChange={setEditIsPinned}
              label={copy.pinLabel}
            />

            {errorMessage ? (
              <FormMessage tone="error">{errorMessage}</FormMessage>
            ) : null}

            <div className="flex justify-end gap-2 pt-1">
              <DialogClose asChild>
                <Button variant="secondary" size="sm">
                  {dictionary.common.cancel}
                </Button>
              </DialogClose>

              <Button
                type="submit"
                variant="accent"
                size="sm"
                disabled={isPending}
              >
                {isPending ? dictionary.common.loading : dictionary.common.save}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
