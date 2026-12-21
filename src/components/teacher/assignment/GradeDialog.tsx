"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  Button,
  Caption,
  Copy,
  Dialog,
  DialogContent,
  FormField,
  Input,
  Notice,
  Textarea,
} from "@/components/foundations";
import { AttachmentList } from "@/components/media/AttachmentList";
import { gradeSubmissionAction } from "@/features/teacher/actions";
import type {
  TeacherAssignmentDetail,
  TeacherSubmissionRow,
} from "@/features/teacher/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface GradeDialogProps {
  detail: TeacherAssignmentDetail;
  row: TeacherSubmissionRow;
  waitingCount: number;
  onNext: () => void;
  onClose: () => void;
}

export function GradeDialog({
  detail,
  row,
  waitingCount,
  onNext,
  onClose,
}: GradeDialogProps) {
  const router = useRouter();
  const { dictionary } = useLocale();
  const teacherCopy = dictionary.teacher;
  const copy = teacherCopy.assignment;

  const [scoreText, setScoreText] = useState(row.score?.toString() ?? "");
  const [feedback, setFeedback] = useState(row.feedback ?? "");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const canContinue = waitingCount > 0 && row.status === "submitted";

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const shouldContinue =
      event.nativeEvent.submitter?.getAttribute("value") === "next";
    setErrorMessage(null);

    startTransition(async () => {
      const result = await gradeSubmissionAction({
        assignmentId: detail.assignmentId,
        studentId: row.studentId,
        score: Number(scoreText),
        feedback,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? teacherCopy.classwork.actionFailed);

        return;
      }

      if (shouldContinue) {
        onNext();
      } else {
        onClose();
      }

      router.refresh();
    });
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent
        size="lg"
        title={row.studentName}
        description={detail.title}
        closeLabel={dictionary.common.close}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4 border-y border-border-default py-5">
            {row.status === "missing" ? (
              <Copy>{teacherCopy.notSubmittedYet}</Copy>
            ) : null}

            {row.answerText ? (
              <Copy
                tone="primary"
                className="max-h-[40vh] overflow-y-auto whitespace-pre-wrap wrap-break-word"
              >
                {row.answerText}
              </Copy>
            ) : null}

            <AttachmentList attachments={row.attachments} />
          </div>

          <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <FormField
              id="grade-score"
              label={fillCopy(copy.scoreOutOf, { max: detail.maxScore })}
            >
              <Input
                id="grade-score"
                type="number"
                required
                autoFocus
                min={0}
                max={detail.maxScore}
                value={scoreText}
                onChange={(event) => setScoreText(event.target.value)}
              />
            </FormField>

            <FormField
              id="grade-feedback"
              label={dictionary.student.teacherFeedbackLabel}
            >
              <Textarea
                id="grade-feedback"
                rows={2}
                value={feedback}
                onChange={(event) => setFeedback(event.target.value)}
                placeholder={teacherCopy.feedbackPlaceholder}
              />
            </FormField>
          </div>

          {errorMessage ? <Notice tone="danger">{errorMessage}</Notice> : null}

          <div className="flex flex-wrap items-center justify-end gap-3">
            {canContinue ? (
              <Caption className="mr-auto">
                {fillCopy(copy.waitingAfter, { count: waitingCount })}
              </Caption>
            ) : null}

            {canContinue ? (
              <Button type="submit" value="next" disabled={isPending}>
                {isPending ? dictionary.common.loading : copy.saveAndNext}
              </Button>
            ) : null}

            <Button
              type="submit"
              variant={canContinue ? "secondary" : "primary"}
              disabled={isPending}
              className={canContinue ? "-order-1" : ""}
            >
              {teacherCopy.gradeAction}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
