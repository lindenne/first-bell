"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import {
  Button,
  Copy,
  Notice,
  PageContainer,
  PageHeader,
  SectionTitle,
} from "@/components/foundations";
import { startStudentExamAction } from "@/features/exams/actions";
import type { StudentExamRunnerData } from "@/features/exams/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface ExamStartProps {
  data: StudentExamRunnerData;
}

const LONGEST_WAIT_MS = 24 * 60 * 60 * 1000;

export function ExamStart({ data }: ExamStartProps) {
  const router = useRouter();
  const { locale, dictionary } = useLocale();
  const copy = dictionary.exams.student;
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const serverNowMs = new Date(data.serverNowIso).getTime();
  const msUntilOpen = data.startsAt
    ? new Date(data.startsAt).getTime() - serverNowMs
    : 0;
  const isClosed =
    data.endsAt !== null && serverNowMs > new Date(data.endsAt).getTime();
  const closesAt = formatShortDateTime(data.endsAt, locale);

  // Brings up the start button by itself for students who wait on this page.
  useEffect(() => {
    if (msUntilOpen <= 0 || msUntilOpen > LONGEST_WAIT_MS) {
      return;
    }

    const timerId = window.setTimeout(
      () => router.refresh(),
      msUntilOpen + 1000,
    );

    return () => window.clearTimeout(timerId);
  }, [msUntilOpen, router]);

  function getBlockedReason(): string | null {
    if (msUntilOpen > 0) {
      return fillCopy(dictionary.student.home.examOpens, {
        date: formatShortDateTime(data.startsAt, locale) ?? "",
      });
    }

    if (isClosed) {
      return copy.closed;
    }

    return data.questionCount === 0 ? copy.noQuestions : null;
  }

  function handleStart() {
    setErrorMessage(null);

    // Browsers only allow fullscreen straight from the tap. iPhones never do.
    if (document.documentElement.requestFullscreen) {
      void document.documentElement.requestFullscreen().catch(() => undefined);
    }

    startTransition(async () => {
      const result = await startStudentExamAction(data.examId).catch(() => null);

      if (!result?.ok) {
        setErrorMessage(result?.error ?? copy.startFailed);

        return;
      }

      router.refresh();
    });
  }

  const blockedReason = getBlockedReason();
  const rules = [
    fillCopy(copy.ruleTime, { minutes: data.durationMinutes }),
    copy.ruleStay,
    copy.ruleOffline,
  ];

  return (
    <PageContainer className="space-y-10">
      <PageHeader
        title={data.title}
        parentHref="/student/tasks?tab=exams"
        parentLabel={dictionary.student.work.pageTitle}
        meta={`${fillCopy(dictionary.student.home.examReadyDetail, {
          subject: data.subjectName,
          questions: data.questionCount,
          minutes: data.durationMinutes,
        })}.${
          closesAt
            ? ` ${fillCopy(dictionary.exams.teacher.closes, { date: closesAt })}.`
            : ""
        }`}
      />

      <div className="max-w-2xl space-y-10">
        {data.description ? (
          <Copy tone="primary" className="whitespace-pre-wrap wrap-break-word">
            {data.description}
          </Copy>
        ) : null}

        <section className="space-y-4">
          <SectionTitle>{copy.rulesTitle}</SectionTitle>

          <ol className="divide-y divide-border-default border-y border-border-default">
            {rules.map((rule, ruleIndex) => (
              <li key={rule} className="flex gap-4 py-4">
                <Copy className="w-4 shrink-0">
                  {ruleIndex + 1}
                </Copy>

                <Copy tone="primary">{rule}</Copy>
              </li>
            ))}
          </ol>
        </section>

        {errorMessage ? <Notice tone="danger">{errorMessage}</Notice> : null}

        {blockedReason ? (
          <Notice>{blockedReason}</Notice>
        ) : (
          <Button
            size="lg"
            className="w-full sm:w-auto"
            disabled={isPending}
            onClick={handleStart}
          >
            {isPending
              ? dictionary.common.loading
              : dictionary.student.home.startExam}
          </Button>
        )}
      </div>
    </PageContainer>
  );
}
