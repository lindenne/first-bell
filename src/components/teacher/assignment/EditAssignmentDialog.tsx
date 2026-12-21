"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  Button,
  ConfirmButton,
  Dialog,
  DialogClose,
  DialogContent,
  FilePicker,
  FormField,
  Input,
  Notice,
  Textarea,
} from "@/components/foundations";
import { AttachmentList } from "@/components/media/AttachmentList";
import {
  deleteAssignmentAction,
  updateAssignmentAction,
} from "@/features/teacher/actions";
import type { TeacherAssignmentDetail } from "@/features/teacher/types";
import { formatDateTimeInput } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { uploadFiles } from "@/lib/upload-client";

interface EditAssignmentDialogProps {
  detail: TeacherAssignmentDetail;
  onClose: () => void;
}

export function EditAssignmentDialog({
  detail,
  onClose,
}: EditAssignmentDialogProps) {
  const router = useRouter();
  const { dictionary } = useLocale();
  const teacherCopy = dictionary.teacher;
  const actionFailed = teacherCopy.classwork.actionFailed;

  const highestScore = Math.max(0, ...detail.rows.map((row) => row.score ?? 0));

  const [title, setTitle] = useState(detail.title);
  const [description, setDescription] = useState(detail.description);
  const [dueAt, setDueAt] = useState(formatDateTimeInput(detail.dueAt));
  const [maxScore, setMaxScore] = useState(String(detail.maxScore));
  const [videoUrl, setVideoUrl] = useState(detail.videoUrl ?? "");
  const [files, setFiles] = useState<File[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (Number(maxScore) < highestScore) {
      setErrorMessage(
        fillCopy(teacherCopy.assignment.maxBelowScore, { score: highestScore }),
      );

      return;
    }

    startTransition(async () => {
      const upload = await uploadFiles(files);

      if (upload.error) {
        setErrorMessage(upload.error);

        return;
      }

      const result = await updateAssignmentAction({
        assignmentId: detail.assignmentId,
        title,
        description,
        dueAt: dueAt || undefined,
        maxScore: Number(maxScore) || detail.maxScore,
        videoUrl,
        attachmentIds: upload.attachmentIds,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? actionFailed);

        return;
      }

      onClose();
      router.refresh();
    });
  }

  function handleDelete() {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await deleteAssignmentAction(detail.assignmentId);

      if (!result.ok) {
        setErrorMessage(result.error ?? actionFailed);

        return;
      }

      // Next keeps the page we leave in memory, so close first or Back reopens it.
      onClose();
      router.push(`/teacher/classes/${detail.classSubjectId}`);
    });
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent
        title={teacherCopy.editAssignment}
        closeLabel={dictionary.common.close}
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <FormField id="edit-assignment-title" label={teacherCopy.titleLabel}>
            <Input
              id="edit-assignment-title"
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </FormField>

          <FormField
            id="edit-assignment-body"
            label={teacherCopy.descriptionLabel}
          >
            <Textarea
              id="edit-assignment-body"
              required
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="edit-assignment-due" label={teacherCopy.dueDateLabel}>
              <Input
                id="edit-assignment-due"
                type="datetime-local"
                value={dueAt}
                onChange={(event) => setDueAt(event.target.value)}
              />
            </FormField>

            <FormField
              id="edit-assignment-max"
              label={teacherCopy.maxScoreLabel}
            >
              <Input
                id="edit-assignment-max"
                type="number"
                min={1}
                max={1000}
                value={maxScore}
                onChange={(event) => setMaxScore(event.target.value)}
              />
            </FormField>
          </div>

          <FormField
            id="edit-assignment-video"
            label={teacherCopy.videoUrlLabel}
            hint={teacherCopy.videoUrlHint}
          >
            <Input
              id="edit-assignment-video"
              type="url"
              value={videoUrl}
              onChange={(event) => setVideoUrl(event.target.value)}
            />
          </FormField>

          <AttachmentList
            attachments={detail.attachments}
            showImagePreviews={false}
          />

          <FilePicker
            id="edit-assignment-files"
            label={teacherCopy.attachFilesLabel}
            hint={teacherCopy.attachFilesHint}
            accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
            multiple
            fileNames={files.map((file) => file.name)}
            onFilesSelected={setFiles}
          />

          {errorMessage ? <Notice tone="danger">{errorMessage}</Notice> : null}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <ConfirmButton
              label={teacherCopy.deleteAssignment}
              question={teacherCopy.assignment.deleteQuestion}
              confirmLabel={teacherCopy.deletePost}
              cancelLabel={dictionary.common.cancel}
              disabled={isPending}
              onConfirm={handleDelete}
            />

            <div className="ml-auto flex items-center gap-3">
              <DialogClose asChild>
                <Button variant="secondary">{dictionary.common.cancel}</Button>
              </DialogClose>

              <Button type="submit" disabled={isPending}>
                {isPending ? dictionary.common.loading : dictionary.common.save}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
