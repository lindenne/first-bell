"use client";

import { useState } from "react";
import {
  Caption,
  FilterRow,
  Input,
  Notice,
  RowLink,
  RowList,
} from "@/components/foundations";
import type { TeacherAssignmentSummary } from "@/features/teacher/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface AssignmentListProps {
  assignments: TeacherAssignmentSummary[];
}

type AssignmentFilter = "all" | "to_grade" | "done";

function getWaitingCount(assignment: TeacherAssignmentSummary): number {
  return Math.max(0, assignment.submittedCount - assignment.gradedCount);
}

export function AssignmentList({ assignments }: AssignmentListProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.teacher.classwork;
  const [filter, setFilter] = useState<AssignmentFilter>("all");
  const [searchText, setSearchText] = useState("");

  const assignmentsByFilter = {
    all: assignments,
    to_grade: assignments.filter((item) => getWaitingCount(item) > 0),
    done: assignments.filter((item) => getWaitingCount(item) === 0),
  };
  const searchKey = searchText.trim().toLowerCase();
  const visibleAssignments = assignmentsByFilter[filter].filter((assignment) =>
    assignment.title.toLowerCase().includes(searchKey),
  );

  if (assignments.length === 0) {
    return <Notice>{copy.empty}</Notice>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterRow
          label={copy.filterLabel}
          options={[
            {
              value: "all",
              label: dictionary.common.all,
              count: assignments.length,
            },
            {
              value: "to_grade",
              label: copy.filterToGrade,
              count: assignmentsByFilter.to_grade.length,
            },
            {
              value: "done",
              label: copy.filterDone,
              count: assignmentsByFilter.done.length,
            },
          ]}
          value={filter}
          onChange={setFilter}
        />

        <Input
          type="search"
          compact
          aria-label={dictionary.student.searchAssignmentsPlaceholder}
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          placeholder={dictionary.student.searchAssignmentsPlaceholder}
          className="sm:max-w-64"
        />
      </div>

      {visibleAssignments.length === 0 ? (
        <Notice>{copy.noMatch}</Notice>
      ) : (
        <RowList>
          {visibleAssignments.map((assignment) => {
            const waitingCount = getWaitingCount(assignment);
            const dueDate = formatShortDateTime(assignment.dueAt, locale);

            return (
              <li key={assignment.assignmentId}>
                <RowLink
                  href={`/teacher/assignments/${assignment.assignmentId}`}
                >
                  <span className="min-w-0 flex-1">
                    <Caption
                      tone="primary"
                      emphasis
                      className="block wrap-break-word"
                    >
                      {assignment.title}
                    </Caption>

                    <Caption className="block">
                      {dueDate
                        ? fillCopy(copy.due, { date: dueDate })
                        : dictionary.student.noDueDate}
                    </Caption>
                  </span>

                  <span className="shrink-0 text-right">
                    {waitingCount > 0 ? (
                      <Caption tone="primary" emphasis className="block">
                        {fillCopy(copy.toGrade, { count: waitingCount })}
                      </Caption>
                    ) : null}

                    <Caption className="block">
                      {fillCopy(copy.turnedIn, {
                        count: assignment.submittedCount,
                        total: assignment.totalStudents,
                      })}
                    </Caption>
                  </span>
                </RowLink>
              </li>
            );
          })}
        </RowList>
      )}
    </div>
  );
}
