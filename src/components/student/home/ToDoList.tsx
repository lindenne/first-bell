"use client";

import {
  Caption,
  Notice,
  RowLink,
  RowList,
  SectionTitle,
  TextLink,
} from "@/components/foundations";
import type { StudentExamListItem } from "@/features/exams/types";
import {
  getListedExams,
  isTaskLate,
  sortTasksForHome,
} from "@/features/student/home-tasks";
import type { StudentTaskSummary } from "@/features/student/types";
import {
  formatShortDate,
  formatShortDateTime,
  formatTime,
  getDaysUntil,
} from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface ToDoListProps {
  tasks: StudentTaskSummary[];
  exams: StudentExamListItem[];
  now: Date | null;
}

const PREVIEW_COUNT = 5;

export function ToDoList({ tasks, exams, now }: ToDoListProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.student.home;

  const visibleTasks = (now ? sortTasksForHome(tasks, now) : tasks).slice(
    0,
    PREVIEW_COUNT,
  );
  const visibleExams = now ? getListedExams(exams, now) : [];
  const isEmpty = visibleTasks.length === 0 && visibleExams.length === 0;

  function getExamState(exam: StudentExamListItem): string {
    if (exam.status === "locked") {
      return copy.examLocked;
    }

    return exam.startsAt && now && new Date(exam.startsAt) > now
      ? fillCopy(copy.examOpens, {
          date: formatShortDateTime(exam.startsAt, locale) ?? "",
        })
      : copy.startExam;
  }

  /** The day in large type, then the detail that day still leaves open. */
  function describeDue(dueAt: Date, isLate: boolean): [string, string] {
    const date = formatShortDate(dueAt, locale);
    const time = formatTime(dueAt, locale);

    if (isLate) {
      return [copy.late, date];
    }

    const daysUntil = now ? getDaysUntil(dueAt, now) : null;

    if (daysUntil === 0) {
      return [copy.dueToday, time];
    }

    return [daysUntil === 1 ? copy.dueTomorrow : date, time];
  }

  return (
    <section className="space-y-5">
      <div className="flex items-baseline justify-between gap-4">
        <SectionTitle>{copy.todoTitle}</SectionTitle>

        {tasks.length > PREVIEW_COUNT ? (
          <TextLink href="/student/tasks">
            {fillCopy(copy.seeAll, { count: tasks.length })}
          </TextLink>
        ) : null}
      </div>

      {isEmpty ? (
        <Notice>{copy.nothingToDo}</Notice>
      ) : (
        // The order depends on the time, so stay hidden until the clock is known.
        <div className={now ? "" : "opacity-0"}>
          <RowList>
            {visibleExams.map((exam) => (
              <li key={exam.examId}>
                <RowLink href={`/student/exams/${exam.examId}`}>
                  <span className="min-w-0 flex-1">
                    <Caption tone="primary" emphasis className="block truncate">
                      {exam.title}
                    </Caption>

                    <Caption className="block truncate">
                      {fillCopy(copy.examLine, {
                        subject: exam.subjectName,
                        minutes: exam.durationMinutes,
                      })}
                    </Caption>
                  </span>

                  <Caption
                    tone={exam.status === "locked" ? "danger" : "primary"}
                    emphasis
                    className="shrink-0"
                  >
                    {getExamState(exam)}
                  </Caption>
                </RowLink>
              </li>
            ))}

            {visibleTasks.map((task) => {
              const isLate = now !== null && isTaskLate(task, now);
              const [dueDay, dueDetail] = task.dueAt
                ? describeDue(task.dueAt, isLate)
                : [null, dictionary.student.noDueDate];

              return (
                <li key={task.assignmentId}>
                  <RowLink href={`/student/assignments/${task.assignmentId}`}>
                    <span className="min-w-0 flex-1">
                      <Caption
                        tone="primary"
                        emphasis
                        className="block truncate"
                      >
                        {task.title}
                      </Caption>

                      <Caption className="block truncate">
                        {task.subjectName}
                      </Caption>
                    </span>

                    <span className="shrink-0 text-right">
                      <Caption
                        tone={isLate ? "danger" : "primary"}
                        emphasis
                        className="block"
                      >
                        {dueDay}
                      </Caption>

                      <Caption className="block">{dueDetail}</Caption>
                    </span>
                  </RowLink>
                </li>
              );
            })}
          </RowList>
        </div>
      )}
    </section>
  );
}
