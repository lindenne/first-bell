"use client";

import {
  Notice,
  RowList,
  SectionTitle,
  TextLink,
} from "@/components/foundations";
import type { StudentExamListItem } from "@/features/exams/types";
import type { StudentTaskSummary } from "@/features/student/types";
import { groupExams, sortTasksByUrgency } from "@/features/student/work";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { ExamRow } from "../work/ExamRow";
import { TaskRow } from "../work/TaskRow";

interface ToDoListProps {
  tasks: StudentTaskSummary[];
  exams: StudentExamListItem[];
  now: Date | null;
}

const PREVIEW_COUNT = 5;

export function ToDoList({ tasks, exams, now }: ToDoListProps) {
  const copy = useLocale().dictionary.student.home;

  const visibleTasks = (now ? sortTasksByUrgency(tasks, now) : tasks).slice(
    0,
    PREVIEW_COUNT,
  );
  const examGroups = now ? groupExams(exams, now) : null;
  const visibleExams = examGroups
    ? [...examGroups.open, ...examGroups.upcoming]
    : [];
  const isEmpty = visibleTasks.length === 0 && visibleExams.length === 0;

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
            {now
              ? visibleExams.map((exam) => (
                  <ExamRow
                    key={exam.examId}
                    exam={exam}
                    now={now}
                    detail={fillCopy(copy.examLine, {
                      subject: exam.subjectName,
                      minutes: exam.durationMinutes,
                    })}
                  />
                ))
              : null}

            {visibleTasks.map((task) => (
              <TaskRow key={task.assignmentId} task={task} now={now} />
            ))}
          </RowList>
        </div>
      )}
    </section>
  );
}
