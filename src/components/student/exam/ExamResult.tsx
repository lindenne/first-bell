"use client";

import {
  Copy,
  Headline,
  PageContainer,
  PageHeader,
  SectionTitle,
} from "@/components/foundations";
import type {
  StudentExamAttempt,
  StudentExamRunnerData,
} from "@/features/exams/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface ExamResultProps {
  data: StudentExamRunnerData;
  attempt: StudentExamAttempt;
}

export function ExamResult({ data, attempt }: ExamResultProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.exams.student;
  const sentAt = formatShortDateTime(attempt.submittedAt, locale) ?? "";

  return (
    <PageContainer className="space-y-10">
      <PageHeader
        title={data.title}
        parentHref="/student/tasks?tab=exams"
        parentLabel={dictionary.student.work.pageTitle}
        meta={`${data.subjectName}. ${fillCopy(
          dictionary.exams.teacher.submittedAt,
          { date: sentAt },
        )}.`}
      />

      <section className="max-w-2xl space-y-4">
        <SectionTitle>{dictionary.student.work.scoreTitle}</SectionTitle>

        <div className="space-y-2 border-t border-border-default pt-4">
          {attempt.gradingStatus === "pending_review" ? (
            <Copy tone="primary">{copy.waitingForTeacher}</Copy>
          ) : attempt.score === null ? (
            <Copy tone="primary">{copy.scoreLater}</Copy>
          ) : (
            <>
              <Headline>{attempt.score} / 100</Headline>

              {attempt.earnedPoints !== null && attempt.maxPoints !== null ? (
                <Copy>
                  {fillCopy(copy.pointsEarned, {
                    earned: attempt.earnedPoints,
                    total: attempt.maxPoints,
                  })}
                </Copy>
              ) : null}
            </>
          )}
        </div>
      </section>
    </PageContainer>
  );
}
