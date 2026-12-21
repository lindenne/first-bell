"use client";

import { useState } from "react";
import {
  Caption,
  Copy,
  RowLink,
  RowList,
  SectionTitle,
  TextButton,
} from "@/components/foundations";
import type { AdminAttendanceStudentRow } from "@/features/attendance/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

const PREVIEW_COUNT = 5;

interface OftenAbsentListProps {
  students: AdminAttendanceStudentRow[];
  month: string;
}

export function OftenAbsentList({ students, month }: OftenAbsentListProps) {
  const copy = useLocale().dictionary.attendance;
  const [showsEveryone, setShowsEveryone] = useState(false);
  const visibleStudents = showsEveryone
    ? students
    : students.slice(0, PREVIEW_COUNT);

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <SectionTitle>{copy.oftenAbsentTitle}</SectionTitle>

        <Copy>{copy.oftenAbsentHint}</Copy>
      </div>

      <RowList>
        {visibleStudents.map((student) => (
          <li key={student.studentId}>
            <RowLink
              href={`/admin/attendance/${student.classId}?month=${month}`}
            >
              <span className="min-w-0 flex-1">
                <Caption tone="primary" emphasis className="block truncate">
                  {student.studentName}
                </Caption>

                <Caption className="block">{student.className}</Caption>
              </span>

              <Caption tone="danger" emphasis className="shrink-0">
                {fillCopy(copy.absentDays, { count: student.absentDays })}
              </Caption>
            </RowLink>
          </li>
        ))}
      </RowList>

      {visibleStudents.length < students.length ? (
        <TextButton onClick={() => setShowsEveryone(true)}>
          {fillCopy(copy.showAllStudents, { count: students.length })}
        </TextButton>
      ) : null}
    </section>
  );
}
