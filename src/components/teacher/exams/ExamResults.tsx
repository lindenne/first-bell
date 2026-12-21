"use client";

import { useState, useTransition } from "react";
import {
  Button,
  Caption,
  EditorialTitle,
  FilterRow,
  Notice,
} from "@/components/foundations";
import {
  forceSubmitExamAttemptAction,
  unlockExamAttemptAction,
} from "@/features/exams/actions";
import {
  ATTEMPT_STATUS_ORDER,
  getAverageScore,
  sortAttempts,
} from "@/features/exams/exam-results";
import type {
  TeacherExamAttemptRow,
  TeacherExamDetail,
} from "@/features/exams/types";
import type { ActionResult } from "@/features/types";
import { downloadCsv } from "@/lib/csv-download";
import { buildExamFileName, buildExamResultsCsv } from "@/lib/exam-csv";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { ExamResultRow } from "./ExamResultRow";
import { ReviewAnswersDialog } from "./ReviewAnswersDialog";

interface ExamResultsProps {
  detail: TeacherExamDetail;
  onChanged: () => Promise<void>;
}

type AttemptStatus = TeacherExamAttemptRow["status"];
type AttemptFilter = "all" | AttemptStatus;

export function ExamResults({ detail, onChanged }: ExamResultsProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.exams.teacher;
  const [filter, setFilter] = useState<AttemptFilter>("all");
  const [reviewStudentId, setReviewStudentId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const averageScore = getAverageScore(detail.attempts);
  const submittedCount = detail.attempts.filter(
    (attempt) =>
      attempt.status === "graded" || attempt.status === "pending_review",
  ).length;
  const visibleAttempts = sortAttempts(detail.attempts).filter(
    (attempt) => filter === "all" || attempt.status === filter,
  );
  const reviewAttempt = detail.attempts.find(
    (attempt) => attempt.studentId === reviewStudentId,
  );
  const statusLabels: Record<AttemptStatus, string> = {
    locked: copy.filterLocked,
    pending_review: copy.filterToGrade,
    in_progress: copy.filterWorking,
    graded: copy.filterGraded,
    not_started: copy.filterNotStarted,
  };

  function runAttemptAction(action: () => Promise<ActionResult>) {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await action();

      if (!result.ok) {
        setErrorMessage(result.error ?? dictionary.common.actionFailed);
      }

      await onChanged();
    });
  }

  function handleExport() {
    const csvContent = buildExamResultsCsv({
      attempts: detail.attempts,
      headers: {
        nis: "NIS",
        studentName: dictionary.teacher.studentColumn,
        status: dictionary.teacher.statusColumn,
        violations: dictionary.exams.violationsColumn,
        score: dictionary.teacher.scoreColumn,
        submittedAt: dictionary.student.submitted,
      },
      statusLabels,
    });

    downloadCsv(csvContent, buildExamFileName(detail.className, detail.title));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="space-y-1">
          <EditorialTitle>
            {averageScore === null
              ? copy.noScores
              : fillCopy(copy.average, { average: averageScore.toFixed(1) })}
          </EditorialTitle>

          <Caption className="block">
            {fillCopy(copy.submitted, {
              count: submittedCount,
              total: detail.attempts.length,
            })}
            . {copy.liveHint}
          </Caption>
        </div>

        <Button variant="secondary" onClick={handleExport}>
          {dictionary.teacher.exportCsvAction}
        </Button>
      </div>

      <FilterRow
        label={copy.filterLabel}
        options={[
          {
            value: "all" as AttemptFilter,
            label: dictionary.common.all,
            count: detail.attempts.length,
          },
          ...ATTEMPT_STATUS_ORDER.map((status) => ({
            value: status,
            label: statusLabels[status],
            count: detail.attempts.filter(
              (attempt) => attempt.status === status,
            ).length,
          })),
        ]}
        value={filter}
        onChange={setFilter}
      />

      {errorMessage ? <Notice tone="danger">{errorMessage}</Notice> : null}

      {visibleAttempts.length === 0 ? (
        <Notice>{copy.noStudents}</Notice>
      ) : (
        <ul className="divide-y divide-border-default border-y border-border-default">
          {visibleAttempts.map((attempt) => (
            <ExamResultRow
              key={attempt.studentId}
              attempt={attempt}
              questionCount={detail.questions.length}
              disabled={isPending}
              onReview={() => setReviewStudentId(attempt.studentId)}
              onUnlock={(attemptId) =>
                runAttemptAction(() => unlockExamAttemptAction(attemptId))
              }
              onSubmitForStudent={(attemptId) =>
                runAttemptAction(() => forceSubmitExamAttemptAction(attemptId))
              }
            />
          ))}
        </ul>
      )}

      {reviewAttempt ? (
        <ReviewAnswersDialog
          key={reviewAttempt.studentId}
          attempt={reviewAttempt}
          questions={detail.questions}
          onSaved={onChanged}
          onClose={() => setReviewStudentId(null)}
        />
      ) : null}
    </div>
  );
}
