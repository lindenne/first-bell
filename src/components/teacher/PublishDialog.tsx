"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  Button,
  Caption,
  CheckRow,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  FilePicker,
  FormField,
  FormMessage,
  Input,
  Label,
  RowList,
  Textarea,
} from "@/components/foundations";
import { VideoEmbed } from "@/components/media/VideoEmbed";
import {
  createAssignmentAction,
  createPostAction,
} from "@/features/teacher/actions";
import type { TeacherNavigation } from "@/features/teacher/types";
import { useLocale } from "@/lib/i18n/context";
import { uploadFiles } from "@/lib/upload-client";

const DEFAULT_MAX_SCORE = "100";

interface PublishDialogProps {
  kind: "material" | "assignment";
  classes: TeacherNavigation["classes"];
}

export function PublishDialog({ kind, classes }: PublishDialogProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.teacher;
  const [isOpen, setIsOpen] = useState(false);

  const isAssignment = kind === "assignment";
  const title = isAssignment ? copy.newAssignment : copy.postMaterial;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant={isAssignment ? "primary" : "secondary"}>{title}</Button>
      </DialogTrigger>

      <DialogContent
        title={title}
        description={classes.length > 1 ? copy.publishClassesHint : undefined}
        closeLabel={dictionary.common.close}
      >
        <PublishForm
          kind={kind}
          classes={classes}
          onPublished={() => setIsOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

interface PublishFormProps extends PublishDialogProps {
  onPublished: () => void;
}

function PublishForm({ kind, classes, onPublished }: PublishFormProps) {
  const router = useRouter();
  const { dictionary } = useLocale();
  const copy = dictionary.teacher;

  const [selectedClassIds, setSelectedClassIds] = useState<string[]>(
    classes.map((taughtClass) => taughtClass.classSubjectId),
  );
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [dueAt, setDueAt] = useState("");
  const [maxScore, setMaxScore] = useState(DEFAULT_MAX_SCORE);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function toggleClass(classSubjectId: string) {
    setSelectedClassIds((currentIds) =>
      currentIds.includes(classSubjectId)
        ? currentIds.filter((existingId) => existingId !== classSubjectId)
        : [...currentIds, classSubjectId],
    );
  }

  function publish(attachmentIds: string[]) {
    const sharedInput = {
      classSubjectIds: selectedClassIds,
      title,
      videoUrl,
      attachmentIds,
    };

    if (kind === "material") {
      return createPostAction({
        ...sharedInput,
        type: "material",
        content: body,
      });
    }

    return createAssignmentAction({
      ...sharedInput,
      description: body,
      dueAt: dueAt || undefined,
      maxScore: Number(maxScore) || Number(DEFAULT_MAX_SCORE),
    });
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      let attachmentIds: string[] = [];

      if (files.length > 0) {
        const uploadResult = await uploadFiles(files);

        if (uploadResult.error) {
          setErrorMessage(uploadResult.error);

          return;
        }

        attachmentIds = uploadResult.attachmentIds;
      }

      const result = await publish(attachmentIds);

      if (!result.ok) {
        setErrorMessage(result.error ?? copy.publishFailed);

        return;
      }

      onPublished();
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {classes.length > 1 ? (
        <div className="space-y-2">
          <Label className="block">{copy.publishClassesLabel}</Label>

          <RowList>
            {classes.map((taughtClass) => (
              <li key={taughtClass.classSubjectId}>
                <CheckRow
                  checked={selectedClassIds.includes(taughtClass.classSubjectId)}
                  onChange={() => toggleClass(taughtClass.classSubjectId)}
                >
                  <Caption tone="primary">
                    {taughtClass.className} {taughtClass.subjectName}
                  </Caption>
                </CheckRow>
              </li>
            ))}
          </RowList>
        </div>
      ) : null}

      <FormField id={`${kind}-title`} label={copy.titleLabel}>
        <Input
          id={`${kind}-title`}
          required
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </FormField>

      <FormField id={`${kind}-body`} label={copy.descriptionLabel}>
        <Textarea
          id={`${kind}-body`}
          required
          rows={4}
          value={body}
          onChange={(event) => setBody(event.target.value)}
        />
      </FormField>

      {kind === "assignment" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="assignment-due" label={copy.dueDateLabel}>
            <Input
              id="assignment-due"
              type="datetime-local"
              value={dueAt}
              onChange={(event) => setDueAt(event.target.value)}
            />
          </FormField>

          <FormField id="assignment-max" label={copy.maxScoreLabel}>
            <Input
              id="assignment-max"
              type="number"
              min={1}
              max={1000}
              value={maxScore}
              onChange={(event) => setMaxScore(event.target.value)}
            />
          </FormField>
        </div>
      ) : null}

      <FormField
        id={`${kind}-video`}
        label={copy.videoUrlLabel}
        hint={copy.videoUrlHint}
      >
        <Input
          id={`${kind}-video`}
          type="url"
          value={videoUrl}
          onChange={(event) => setVideoUrl(event.target.value)}
        />
      </FormField>

      {videoUrl.trim() ? <VideoEmbed url={videoUrl} title={title} /> : null}

      <FilePicker
        id={`${kind}-files`}
        label={copy.attachFilesLabel}
        hint={copy.attachFilesHint}
        accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
        multiple
        fileNames={files.map((file) => file.name)}
        onFilesSelected={setFiles}
      />

      {errorMessage ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}

      <div className="flex justify-end gap-3 pt-1">
        <DialogClose asChild>
          <Button variant="secondary">{dictionary.common.cancel}</Button>
        </DialogClose>

        <Button
          type="submit"
          disabled={isPending || selectedClassIds.length === 0}
        >
          {isPending
            ? dictionary.common.loading
            : dictionary.announcements.publishAction}
        </Button>
      </div>
    </form>
  );
}
