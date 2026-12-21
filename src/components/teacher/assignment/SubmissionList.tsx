"use client";

import { useState } from "react";
import {
  Caption,
  FilterRow,
  Notice,
  RowButton,
  RowList,
} from "@/components/foundations";
import type {
  TeacherAssignmentDetail,
  TeacherSubmissionRow,
} from "@/features/teacher/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface SubmissionListProps {
  detail: TeacherAssignmentDetail;
  onGrade: (row: TeacherSubmissionRow) => void;
}

type SubmissionFilter = "all" | TeacherSubmissionRow["status"];

const STATUS_ORDER: Array<TeacherSubmissionRow["status"]> = [
  "submitted",
  "graded",
  "missing",
];

function isLate(row: TeacherSubmissionRow, dueAt: Date | null): boolean {
  return Boolean(dueAt && row.submittedAt && row.submittedAt > dueAt);
}

export function SubmissionList({ detail, onGrade }: SubmissionListProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.teacher.assignment;
  const [filter, setFilter] = useState<SubmissionFilter>("all");

  // Work that is waiting comes first, so grading starts at the top of the list.
  const sortedRows = STATUS_ORDER.flatMap((status) =>
    detail.rows.filter((row) => row.status === status),
  );
  const visibleRows = sortedRows.filter(
    (row) => filter === "all" || row.status === filter,
  );

  function countRows(status: TeacherSubmissionRow["status"]): number {
    return detail.rows.filter((row) => row.status === status).length;
  }

  function describeSubmission(row: TeacherSubmissionRow): string {
    if (!row.submittedAt || row.status === "missing") {
      return row.studentUsername;
    }

    const sentence = isLate(row, detail.dueAt) ? copy.late : copy.turnedInAt;
    const date = formatShortDateTime(row.submittedAt, locale) ?? "";
    const parts = [fillCopy(sentence, { date })];

    if (row.attachments.length > 0) {
      parts.push(
        row.attachments.length === 1
          ? copy.oneFile
          : fillCopy(copy.files, { count: row.attachments.length }),
      );
    }

    return parts.join(", ");
  }

  return (
    <section className="space-y-3">
      <FilterRow
        label={copy.filterLabel}
        options={[
          {
            value: "all",
            label: dictionary.common.all,
            count: detail.rows.length,
          },
          {
            value: "submitted",
            label: copy.filterToGrade,
            count: countRows("submitted"),
          },
          {
            value: "graded",
            label: copy.filterGraded,
            count: countRows("graded"),
          },
          {
            value: "missing",
            label: copy.filterMissing,
            count: countRows("missing"),
          },
        ]}
        value={filter}
        onChange={setFilter}
      />

      {visibleRows.length === 0 ? (
        <Notice>{copy.noStudents}</Notice>
      ) : (
        <RowList>
          {visibleRows.map((row) => (
            <li key={row.studentId}>
              <RowButton onClick={() => onGrade(row)}>
                <span className="min-w-0 flex-1">
                  <Caption tone="primary" emphasis className="block truncate">
                    {row.studentName}
                  </Caption>

                  <Caption className="block">{describeSubmission(row)}</Caption>
                </span>

                {row.status === "missing" ? (
                  <Caption className="shrink-0">{copy.filterMissing}</Caption>
                ) : (
                  <Caption
                    tone="primary"
                    emphasis={row.status === "submitted"}
                    className="shrink-0"
                  >
                    {row.status === "submitted"
                      ? copy.grade
                      : `${row.score} / ${detail.maxScore}`}
                  </Caption>
                )}
              </RowButton>
            </li>
          ))}
        </RowList>
      )}
    </section>
  );
}
