"use client";

import { Caption, Notice } from "@/components/foundations";
import type { TeacherRosterStudent } from "@/features/teacher/types";
import { useLocale } from "@/lib/i18n/context";

interface StudentListProps {
  students: TeacherRosterStudent[];
}

export function StudentList({ students }: StudentListProps) {
  const copy = useLocale().dictionary.teacher.classwork;

  if (students.length === 0) {
    return <Notice>{copy.emptyStudents}</Notice>;
  }

  return (
    <ol className="gap-x-12 border-t border-border-default sm:columns-2">
      {students.map((student, index) => (
        <li
          key={student.studentId}
          className="flex break-inside-avoid items-center gap-4 border-b border-border-default py-3.5"
        >
          <Caption className="w-7 shrink-0 tabular-nums">{index + 1}</Caption>

          <Caption tone="primary" emphasis className="min-w-0 flex-1 truncate">
            {student.fullName}
          </Caption>

          <Caption className="shrink-0 tabular-nums">{student.username}</Caption>
        </li>
      ))}
    </ol>
  );
}
