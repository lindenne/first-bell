"use client";

import type { StudentTaskSummary } from "@/features/student/types";
import { isTaskLate } from "@/features/student/work";
import { formatShortDate, formatTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { useDayLabel } from "./use-day-label";
import { WorkRow } from "./WorkRow";

interface TaskRowProps {
  task: StudentTaskSummary;
  now: Date | null;
  showSubject?: boolean;
}

export function TaskRow({ task, now, showSubject = true }: TaskRowProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.student;
  const getDayLabel = useDayLabel(now);
  const rowProps = {
    href: `/student/assignments/${task.assignmentId}`,
    title: task.title,
    detail: showSubject ? task.subjectName : undefined,
  };

  if (task.status === "graded") {
    return <WorkRow {...rowProps} state={`${task.score} / ${task.maxScore}`} />;
  }

  if (task.status === "submitted") {
    return (
      <WorkRow {...rowProps} state={copy.work.waitingGrade} tone="secondary" />
    );
  }

  if (!task.dueAt) {
    return <WorkRow {...rowProps} state={copy.noDueDate} tone="secondary" />;
  }

  if (now && isTaskLate(task, now)) {
    return (
      <WorkRow
        {...rowProps}
        state={copy.home.late}
        stateDetail={formatShortDate(task.dueAt, locale)}
        tone="danger"
      />
    );
  }

  return (
    <WorkRow
      {...rowProps}
      state={getDayLabel(task.dueAt)}
      stateDetail={formatTime(task.dueAt, locale)}
    />
  );
}
