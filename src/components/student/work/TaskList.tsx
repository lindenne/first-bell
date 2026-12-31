"use client";

import { useState } from "react";
import {
  FilterRow,
  Input,
  Notice,
  RowList,
  Select,
} from "@/components/foundations";
import type {
  StudentAssignmentStatus,
  StudentTaskSummary,
} from "@/features/student/types";
import { sortTasksByUrgency } from "@/features/student/work";
import { useLocale } from "@/lib/i18n/context";
import { TaskRow } from "./TaskRow";

interface TaskListProps {
  tasks: StudentTaskSummary[];
  now: Date | null;
  showSubject?: boolean;
}

const ALL_SUBJECTS = "all";

export function TaskList({ tasks, now, showSubject = true }: TaskListProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.student;
  const [status, setStatus] = useState<StudentAssignmentStatus>("pending");
  const [subjectId, setSubjectId] = useState(ALL_SUBJECTS);
  const [searchText, setSearchText] = useState("");

  if (tasks.length === 0) {
    return <Notice>{copy.work.noTasks}</Notice>;
  }

  const subjects = Array.from(
    new Map(tasks.map((task) => [task.classSubjectId, task.subjectName])),
  );
  const searchKey = searchText.trim().toLowerCase();
  const matchingTasks = tasks.filter(
    (task) =>
      (subjectId === ALL_SUBJECTS || task.classSubjectId === subjectId) &&
      task.title.toLowerCase().includes(searchKey),
  );
  const tasksByStatus = {
    pending: now
      ? sortTasksByUrgency(
          matchingTasks.filter((task) => task.status === "pending"),
          now,
        )
      : matchingTasks.filter((task) => task.status === "pending"),
    submitted: matchingTasks.filter((task) => task.status === "submitted"),
    graded: matchingTasks.filter((task) => task.status === "graded"),
  };
  const visibleTasks = tasksByStatus[status];
  const isNarrowed = subjectId !== ALL_SUBJECTS || searchKey.length > 0;
  const emptyText = {
    pending: copy.home.nothingToDo,
    submitted: copy.work.noneWaiting,
    graded: copy.work.noneGraded,
  }[status];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <FilterRow
          label={copy.work.filterLabel}
          options={[
            {
              value: "pending",
              label: copy.work.toDo,
              count: tasksByStatus.pending.length,
            },
            {
              value: "submitted",
              label: copy.work.waiting,
              count: tasksByStatus.submitted.length,
            },
            {
              value: "graded",
              label: copy.graded,
              count: tasksByStatus.graded.length,
            },
          ]}
          value={status}
          onChange={setStatus}
        />

        <div className="flex flex-wrap gap-3 md:w-112">
          {showSubject && subjects.length > 1 ? (
            <Select
              aria-label={copy.work.subjectLabel}
              value={subjectId}
              onChange={(event) => setSubjectId(event.target.value)}
              className="shrink-0 grow basis-46"
            >
              <option value={ALL_SUBJECTS}>{copy.work.allSubjects}</option>

              {subjects.map(([classSubjectId, subjectName]) => (
                <option key={classSubjectId} value={classSubjectId}>
                  {subjectName}
                </option>
              ))}
            </Select>
          ) : null}

          <Input
            type="search"
            aria-label={copy.searchAssignmentsPlaceholder}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder={copy.searchAssignmentsPlaceholder}
            className="min-w-32 flex-1"
          />
        </div>
      </div>

      {visibleTasks.length === 0 ? (
        <Notice>{isNarrowed ? copy.noMatchingAssignments : emptyText}</Notice>
      ) : (
        // The order depends on the time, so stay hidden until the clock is known.
        <div className={now ? "" : "opacity-0"}>
          <RowList>
            {visibleTasks.map((task) => (
              <TaskRow
                key={task.assignmentId}
                task={task}
                now={now}
                showSubject={showSubject}
              />
            ))}
          </RowList>
        </div>
      )}
    </div>
  );
}
