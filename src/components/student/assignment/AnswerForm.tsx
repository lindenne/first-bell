"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  Button,
  Caption,
  FilePicker,
  FormField,
  Notice,
  RowList,
  SectionTitle,
  TextButton,
  Textarea,
} from "@/components/foundations";
import { AttachmentList } from "@/components/media/AttachmentList";
import { submitAssignmentAction } from "@/features/student/actions";
import type { StudentAssignmentDetail } from "@/features/student/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { uploadFiles } from "@/lib/upload-client";

interface AnswerFormProps {
  detail: StudentAssignmentDetail;
  onClose: () => void;
}

const MAX_FILES = 5;
const MAX_ANSWER_LENGTH = 5000;

export function AnswerForm({ detail, onClose }: AnswerFormProps) {
  const router = useRouter();
  const { dictionary } = useLocale();
  const copy = dictionary.student;
  const [answerText, setAnswerText] = useState(detail.answerText ?? "");
  const [files, setFiles] = useState<File[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isChange = detail.status === "submitted";

  // A phone camera hands over one photo at a time, so add to what is there.
  function handleFilesSelected(newFiles: File[]) {
    const nextFiles = [...files, ...newFiles];

    setErrorMessage(
      nextFiles.length > MAX_FILES
        ? fillCopy(copy.work.fileLimit, { count: MAX_FILES })
        : null,
    );
    setFiles(nextFiles.slice(0, MAX_FILES));
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (!answerText.trim() && files.length === 0) {
      setErrorMessage(copy.work.emptyAnswer);

      return;
    }

    startTransition(async () => {
      const upload =
        files.length > 0
          ? await uploadFiles(files)
          : { attachmentIds: [], error: undefined };

      if (upload.error) {
        setErrorMessage(upload.error);

        return;
      }

      const result = await submitAssignmentAction({
        assignmentId: detail.assignmentId,
        answerText,
        attachmentIds: upload.attachmentIds,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? copy.work.sendFailed);

        return;
      }

      // Swap to the sent answer only once the refreshed one has arrived.
      startTransition(() => {
        router.refresh();
        setFiles([]);
        onClose();
      });
    });
  }

  return (
    <section className="space-y-4">
      <SectionTitle>{copy.yourSubmissionTitle}</SectionTitle>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 border-t border-border-default pt-4"
      >
        <FormField id="student-answer" label={copy.yourAnswerLabel}>
          <Textarea
            id="student-answer"
            value={answerText}
            onChange={(event) => setAnswerText(event.target.value)}
            placeholder={copy.yourAnswerPlaceholder}
            maxLength={MAX_ANSWER_LENGTH}
            rows={6}
          />
        </FormField>

        <AttachmentList
          attachments={detail.attachments}
          showImagePreviews={false}
        />

        <div className="space-y-2">
          <FilePicker
            id="student-file"
            label={copy.attachPhotoLabel}
            hint={copy.attachPhotoHint}
            accept="image/*,.pdf"
            multiple
            fileNames={[]}
            onFilesSelected={handleFilesSelected}
          />

          {files.length > 0 ? (
            <RowList>
              {files.map((file, fileIndex) => (
                <li
                  key={`${file.name}-${file.lastModified}-${fileIndex}`}
                  className="flex items-center justify-between gap-4 py-2"
                >
                  <Caption tone="primary" className="min-w-0 truncate">
                    {file.name}
                  </Caption>

                  <TextButton
                    aria-label={`${copy.work.removeFile} ${file.name}`}
                    disabled={isPending}
                    onClick={() =>
                      setFiles(files.filter((item) => item !== file))
                    }
                  >
                    {copy.work.removeFile}
                  </TextButton>
                </li>
              ))}
            </RowList>
          ) : null}
        </div>

        {errorMessage ? <Notice tone="danger">{errorMessage}</Notice> : null}

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            type="submit"
            className="w-full sm:w-auto"
            disabled={isPending}
          >
            {isPending
              ? dictionary.common.loading
              : isChange
                ? dictionary.common.save
                : copy.turnIn}
          </Button>

          {isChange ? (
            <Button
              variant="secondary"
              className="w-full sm:w-auto"
              disabled={isPending}
              onClick={onClose}
            >
              {dictionary.common.cancel}
            </Button>
          ) : null}
        </div>
      </form>
    </section>
  );
}
