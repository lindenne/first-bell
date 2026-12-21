"use client";

import { Caption, Notice, RowLink, RowList } from "@/components/foundations";
import type { ExamSummaryItem } from "@/features/exams/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { CreateExamDialog } from "./CreateExamDialog";

interface ExamListProps {
  classSubjectId: string;
  exams: ExamSummaryItem[];
}

export function ExamList({ classSubjectId, exams }: ExamListProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.exams.teacher;

  function describeExam(exam: ExamSummaryItem): string {
    const closeDate = formatShortDateTime(exam.endsAt, locale);
    const questions =
      exam.questionCount === 1
        ? copy.oneQuestion
        : fillCopy(copy.questions, { count: exam.questionCount });
    const minutes = fillCopy(copy.minutes, { count: exam.durationMinutes });
    const meta = `${questions}, ${minutes}`;

    return closeDate
      ? `${meta}. ${fillCopy(copy.closes, { date: closeDate })}`
      : meta;
  }

  return (
    <div className="space-y-6">
      <CreateExamDialog classSubjectId={classSubjectId} />

      {exams.length === 0 ? (
        <Notice>{dictionary.exams.noExamsDescription}</Notice>
      ) : (
        <RowList>
          {exams.map((exam) => (
            <li key={exam.examId}>
              <RowLink href={`/teacher/exams/${exam.examId}`}>
                <span className="min-w-0 flex-1">
                  <Caption
                    tone="primary"
                    emphasis
                    className="block wrap-break-word"
                  >
                    {exam.title}
                  </Caption>

                  <Caption className="block">{describeExam(exam)}</Caption>
                </span>

                <span className="max-w-1/2 shrink-0 text-right">
                  {exam.lockedCount > 0 ? (
                    <Caption tone="danger" emphasis className="block">
                      {fillCopy(copy.locked, { count: exam.lockedCount })}
                    </Caption>
                  ) : null}

                  {exam.pendingReviewCount > 0 ? (
                    <Caption tone="primary" emphasis className="block">
                      {fillCopy(copy.toGrade, {
                        count: exam.pendingReviewCount,
                      })}
                    </Caption>
                  ) : null}

                  <Caption className="block">
                    {exam.isPublished
                      ? fillCopy(copy.submitted, {
                          count: exam.submittedCount,
                          total: exam.totalStudents,
                        })
                      : copy.draft}
                  </Caption>
                </span>
              </RowLink>
            </li>
          ))}
        </RowList>
      )}
    </div>
  );
}
