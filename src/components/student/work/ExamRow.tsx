"use client";

import type { StudentExamListItem } from "@/features/exams/types";
import { isExamMissed, isExamUpcoming } from "@/features/student/work";
import { formatTime, getDaysUntil } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { useDayLabel } from "./use-day-label";
import { WorkRow } from "./WorkRow";

interface ExamRowProps {
  exam: StudentExamListItem;
  now: Date;
  detail: string;
}

export function ExamRow({ exam, now, detail }: ExamRowProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.student;
  const getDayLabel = useDayLabel(now);
  const rowProps = {
    href: `/student/exams/${exam.examId}`,
    title: exam.title,
    detail,
  };

  if (exam.status === "locked") {
    return (
      <WorkRow {...rowProps} state={copy.home.examLocked} tone="danger" />
    );
  }

  if (exam.status === "in_progress") {
    return <WorkRow {...rowProps} state={copy.home.resumeExam} />;
  }

  if (exam.status === "graded" && exam.score !== null) {
    return <WorkRow {...rowProps} state={`${exam.score} / 100`} />;
  }

  if (exam.status !== "not_started") {
    return (
      <WorkRow {...rowProps} state={copy.work.waitingGrade} tone="secondary" />
    );
  }

  if (isExamMissed(exam, now)) {
    return <WorkRow {...rowProps} state={copy.work.missed} tone="danger" />;
  }

  if (exam.startsAt && isExamUpcoming(exam, now)) {
    return (
      <WorkRow
        {...rowProps}
        state={getDayLabel(exam.startsAt)}
        stateDetail={fillCopy(copy.home.examOpens, {
          date: formatTime(exam.startsAt, locale),
        })}
      />
    );
  }

  const closing =
    exam.endsAt && getDaysUntil(exam.endsAt, now) === 0
      ? formatTime(exam.endsAt, locale)
      : exam.endsAt && getDayLabel(exam.endsAt);

  return (
    <WorkRow
      {...rowProps}
      state={copy.home.startExam}
      stateDetail={
        closing
          ? fillCopy(dictionary.schedule.untilTime, { time: closing })
          : undefined
      }
    />
  );
}
