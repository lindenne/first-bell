"use client";

import { useState, type SubmitEvent } from "react";
import {
  Button,
  Caption,
  Checkbox,
  FilePicker,
  FormField,
  FormMessage,
  Input,
  RowList,
  Select,
  Textarea,
  TextButton,
} from "@/components/foundations";
import {
  createSchoolAnnouncementAction,
  updateSchoolAnnouncementAction,
} from "@/features/announcements/actions";
import {
  ANNOUNCEMENT_AUDIENCES,
  type AnnouncementAudience,
  type AudienceSizes,
  type SchoolAnnouncementItem,
} from "@/features/announcements/types";
import type { ActionResult } from "@/features/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { uploadFiles } from "@/lib/upload-client";
import { useAdminAction } from "../use-admin-action";

interface AnnouncementFormProps {
  /** Left out for a new announcement. */
  announcement?: SchoolAnnouncementItem;
  audienceSizes: AudienceSizes;
  onDone: () => void;
}

export function AnnouncementForm({
  announcement,
  audienceSizes,
  onDone,
}: AnnouncementFormProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.announcements;
  const { errorMessage, isPending, runAction } = useAdminAction();
  const [audience, setAudience] = useState<AnnouncementAudience>(
    announcement?.audience ?? "all",
  );
  const [title, setTitle] = useState(announcement?.title ?? "");
  const [content, setContent] = useState(announcement?.content ?? "");
  const [isPinned, setIsPinned] = useState(announcement?.isPinned ?? false);
  const [files, setFiles] = useState<File[]>([]);
  const [removedIds, setRemovedIds] = useState<string[]>([]);

  const keptAttachments = (announcement?.attachments ?? []).filter(
    (attachment) => !removedIds.includes(attachment.id),
  );

  async function save(): Promise<ActionResult> {
    const upload = await uploadFiles(files);

    if (upload.error) {
      return { ok: false, error: upload.error };
    }

    const input = {
      audience,
      title,
      content,
      isPinned,
      attachmentIds: upload.attachmentIds,
    };

    return announcement
      ? updateSchoolAnnouncementAction({
          ...input,
          announcementId: announcement.id,
          removedAttachmentIds: removedIds,
        })
      : createSchoolAnnouncementAction(input);
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    runAction(save, onDone);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <FormField
        id="announcement-audience"
        label={copy.audienceLabel}
        hint={
          announcement
            ? copy.editHint
            : fillCopy(copy.reach, { count: audienceSizes[audience] })
        }
      >
        <Select
          id="announcement-audience"
          value={audience}
          onChange={(event) =>
            setAudience(event.target.value as AnnouncementAudience)
          }
        >
          {ANNOUNCEMENT_AUDIENCES.map((option) => (
            <option key={option} value={option}>
              {copy.audiences[option]}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField id="announcement-title" label={copy.titleLabel}>
        <Input
          id="announcement-title"
          required
          minLength={2}
          maxLength={200}
          autoComplete="off"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={copy.titlePlaceholder}
        />
      </FormField>

      <FormField id="announcement-content" label={copy.contentLabel}>
        <Textarea
          id="announcement-content"
          required
          minLength={5}
          maxLength={5000}
          rows={7}
          value={content}
          onChange={(event) => setContent(event.target.value)}
        />
      </FormField>

      {keptAttachments.length > 0 ? (
        <RowList>
          {keptAttachments.map((attachment) => (
            <li
              key={attachment.id}
              className="flex items-center justify-between gap-4 py-3"
            >
              <Caption tone="primary" className="min-w-0 truncate">
                {attachment.fileName}
              </Caption>

              <TextButton
                aria-label={`${copy.removeFile} ${attachment.fileName}`}
                onClick={() =>
                  setRemovedIds((currentIds) => [...currentIds, attachment.id])
                }
              >
                {copy.removeFile}
              </TextButton>
            </li>
          ))}
        </RowList>
      ) : null}

      <FilePicker
        id="announcement-files"
        label={copy.attachmentsLabel}
        buttonLabel={copy.chooseFiles}
        hint={copy.attachmentsHint}
        accept=".pdf,.docx,.pptx,image/jpeg,image/png,image/webp"
        multiple
        fileNames={files.map((file) => file.name)}
        onFilesSelected={setFiles}
      />

      <Checkbox
        id="announcement-pin"
        checked={isPinned}
        onChange={setIsPinned}
        label={copy.pinLabel}
      />

      {errorMessage ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}

      <Button type="submit" fullWidth disabled={isPending}>
        {announcement ? dictionary.common.save : copy.publishAction}
      </Button>
    </form>
  );
}
