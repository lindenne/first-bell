"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  BackLink,
  Badge,
  Body,
  Button,
  Card,
  CardTitle,
  Divider,
  FilePicker,
  FormField,
  FormMessage,
  InsetPanel,
  Mono,
  Muted,
  PageContainer,
  PageTitle,
  Textarea,
} from "@/components/foundations";
import { ClassCommentsPanel } from "@/components/comments/ClassCommentsPanel";
import { AttachmentList } from "@/components/media/AttachmentList";
import { VideoEmbed } from "@/components/media/VideoEmbed";
import type { ClassCommentItem } from "@/features/comments/types";
import { submitAssignmentAction } from "@/features/student/actions";
import type { StudentAssignmentDetail } from "@/features/student/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { uploadFiles } from "@/lib/upload-client";
import { isDateOverdue, useClientNowMs } from "@/lib/use-client-now";

interface StudentAssignmentViewProps {
  detail: StudentAssignmentDetail;
  initialComments?: ClassCommentItem[];
}

export function StudentAssignmentView({
  detail,
  initialComments = [],
}: StudentAssignmentViewProps) {
  const router = useRouter();
  const { locale, dictionary } = useLocale();
  const copy = dictionary.student;
  const [answerText, setAnswerText] = useState(detail.answerText ?? "");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  const nowMs = useClientNowMs();
  const dueLabel = formatShortDateTime(detail.dueAt, locale) ?? copy.noDueDate;
  const submittedAtLabel = formatShortDateTime(detail.submittedAt, locale);
  const isGraded = detail.status === "graded";
  const isOverdue =
    detail.status === "pending" && isDateOverdue(detail.dueAt, nowMs);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsSaved(false);

    startTransition(async () => {
      let uploadedIds: string[] = [];

      if (selectedFiles.length > 0) {
        const uploadResult = await uploadFiles(selectedFiles);
        if (uploadResult.error) {
          setErrorMessage(uploadResult.error);

          return;
        }
        uploadedIds = uploadResult.attachmentIds;
      }

      const result = await submitAssignmentAction({
        assignmentId: detail.assignmentId,
        answerText,
        attachmentIds: uploadedIds,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to turn in assignment.");

        return;
      }

      setSelectedFiles([]);
      setIsSaved(true);
      router.refresh();
    });
  }

  return (
    <PageContainer className="space-y-6">
      <div className="space-y-3">
        <BackLink href={`/student/subjects/${detail.classSubjectId}`}>
          {detail.subjectName}
        </BackLink>

        <header className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Mono>
              {detail.className} · {detail.subjectCode}
            </Mono>

            {isGraded ? (
              <Badge tone="green">
                {detail.score} / {detail.maxScore}
              </Badge>
            ) : detail.status === "submitted" ? (
              <Badge tone="blue">{copy.submitted}</Badge>
            ) : isOverdue ? (
              <Badge tone="danger">{copy.overdue}</Badge>
            ) : (
              <Badge tone="orange">{copy.notTurnedIn}</Badge>
            )}
          </div>

          <PageTitle>{detail.title}</PageTitle>

          <Muted>
            {detail.teacherName} · {copy.dueLabel}: {dueLabel} ·{" "}
            {copy.maxScoreLabel}: {detail.maxScore}
          </Muted>
        </header>
      </div>

      <Card className="space-y-3">
        <Body>{detail.description}</Body>

        {detail.videoUrl ? (
          <VideoEmbed url={detail.videoUrl} title={detail.title} />
        ) : null}

        {detail.assignmentAttachments.length > 0 ? (
          <AttachmentList attachments={detail.assignmentAttachments} />
        ) : null}
      </Card>

      {isGraded ? (
        <div className="space-y-4">
          <Card accentTone="green" accentEdge="left" className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle>{copy.teacherFeedbackLabel}</CardTitle>
              <Badge tone="green">
                {detail.score} / {detail.maxScore}
              </Badge>
            </div>

            <Body>{detail.feedback ?? copy.graded}</Body>
          </Card>

          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>{copy.yourSubmissionTitle}</CardTitle>

              {submittedAtLabel ? (
                <Mono>
                  {copy.submittedAtLabel}: {submittedAtLabel}
                </Mono>
              ) : null}
            </div>

            {detail.answerText ? (
              <InsetPanel>
                <Body>{detail.answerText}</Body>
              </InsetPanel>
            ) : null}

            {detail.attachments.length > 0 ? (
              <AttachmentList
                attachments={detail.attachments}
                showImagePreviews
              />
            ) : null}

            <Muted size="sm">{copy.gradedLockedNote}</Muted>
          </Card>
        </div>
      ) : (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{copy.yourSubmissionTitle}</CardTitle>

            {submittedAtLabel ? (
              <Mono>
                {copy.submittedAtLabel}: {submittedAtLabel}
              </Mono>
            ) : null}
          </div>

          {detail.attachments.length > 0 ? (
            <AttachmentList attachments={detail.attachments} />
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField id="student-answer" label={copy.yourAnswerLabel}>
              <Textarea
                id="student-answer"
                value={answerText}
                onChange={(event) => setAnswerText(event.target.value)}
                placeholder={copy.yourAnswerPlaceholder}
                rows={4}
              />
            </FormField>

            <div className="max-w-md">
              <FilePicker
                id="student-file"
                label={copy.attachPhotoLabel}
                hint={copy.attachPhotoHint}
                accept="image/*,.pdf"
                multiple
                fileNames={selectedFiles.map((fileItem) => fileItem.name)}
                onFilesSelected={setSelectedFiles}
              />
            </div>

            {errorMessage ? (
              <FormMessage tone="error">{errorMessage}</FormMessage>
            ) : null}

            {isSaved ? (
              <FormMessage tone="success">{copy.submitted}</FormMessage>
            ) : null}

            <Divider />

            <div className="flex justify-end">
              <Button
                type="submit"
                variant="accent"
                className="w-full sm:w-auto"
                disabled={isPending}
              >
                {isPending
                  ? dictionary.common.loading
                  : detail.status === "submitted"
                    ? copy.updateAnswer
                    : copy.turnIn}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <ClassCommentsPanel
        assignmentId={detail.assignmentId}
        initialComments={initialComments}
      />
    </PageContainer>
  );
}
