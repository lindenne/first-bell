"use client";

import {
  Button,
  Caption,
  ConfirmButton,
  TextButton,
} from "@/components/foundations";
import type { TeacherExamAttemptRow } from "@/features/exams/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface ExamResultRowProps {
  attempt: TeacherExamAttemptRow;
  questionCount: number;
  disabled: boolean;
  onReview: () => void;
  onUnlock: (attemptId: string) => void;
  onSubmitForStudent: (attemptId: string) => void;
}

export function ExamResultRow({
  attempt,
  questionCount,
  disabled,
  onReview,
  onUnlock,
  onSubmitForStudent,
}: ExamResultRowProps) {
  const { locale, dictionary } = useLocale();
  const examCopy = dictionary.exams;
  const copy = examCopy.teacher;
  const { attemptId, status, violationCount } = attempt;
  const isWorking = status === "locked" || status === "in_progress";
  const isSubmitted = status === "graded" || status === "pending_review";

  function describeAttempt(): string {
    const parts: string[] = [];

    if (isWorking) {
      parts.push(
        fillCopy(copy.answered, {
          count: attempt.answeredCount,
          total: questionCount,
        }),
      );
    }

    if (isSubmitted && attempt.submittedAt) {
      parts.push(
        fillCopy(copy.submittedAt, {
          date: formatShortDateTime(attempt.submittedAt, locale) ?? "",
        }),
      );
    }

    if (violationCount > 0) {
      parts.push(
        violationCount === 1
          ? copy.leftOnce
          : fillCopy(copy.leftTimes, { count: violationCount }),
      );
    }

    return parts.join(", ") || attempt.studentUsername;
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
      <div className="min-w-0">
        <Caption tone="primary" emphasis className="block truncate">
          {attempt.studentName}
        </Caption>

        <Caption className="block">{describeAttempt()}</Caption>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {status === "locked" && attemptId ? (
          <>
            <Caption tone="danger" emphasis>
              {copy.filterLocked}
            </Caption>

            <ConfirmButton
              tone="inherit"
              label={copy.submitForThem}
              question={fillCopy(copy.submitQuestion, {
                name: attempt.studentName,
              })}
              confirmLabel={copy.submitForThem}
              cancelLabel={dictionary.common.cancel}
              disabled={disabled}
              onConfirm={() => onSubmitForStudent(attemptId)}
            />

            <Button
              size="sm"
              variant="secondary"
              disabled={disabled}
              onClick={() => onUnlock(attemptId)}
            >
              {examCopy.unlockAction}
            </Button>
          </>
        ) : null}

        {status === "in_progress" ? (
          <Caption tone="primary">{copy.filterWorking}</Caption>
        ) : null}

        {status === "not_started" ? (
          <Caption>{copy.filterNotStarted}</Caption>
        ) : null}

        {status === "graded" ? (
          <Caption tone="primary" emphasis>
            {attempt.score} / 100
          </Caption>
        ) : null}

        {isSubmitted ? (
          <TextButton onClick={onReview}>
            {status === "pending_review"
              ? examCopy.gradeEssayAction
              : examCopy.reviewAnswersAction}
          </TextButton>
        ) : null}
      </div>
    </li>
  );
}
