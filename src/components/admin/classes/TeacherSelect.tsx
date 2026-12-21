"use client";

import { Select } from "@/components/foundations";
import type { AdminTeacherOption } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface TeacherSelectProps {
  label: string;
  /** Leave out when a teacher has to stay chosen. */
  emptyLabel?: string;
  teachers: AdminTeacherOption[];
  showsHomeroom?: boolean;
  value: string | null;
  onChange: (teacherId: string | null) => void;
}

export function TeacherSelect({
  label,
  emptyLabel,
  teachers,
  showsHomeroom = false,
  value,
  onChange,
}: TeacherSelectProps) {
  const copy = useLocale().dictionary.admin.classPage;

  function describeTeacher(teacher: AdminTeacherOption): string {
    if (!teacher.isActive) {
      return fillCopy(copy.inactiveTeacher, { name: teacher.fullName });
    }

    return showsHomeroom && teacher.homeroomClassNames.length > 0
      ? fillCopy(copy.homeroomElsewhere, {
          name: teacher.fullName,
          classes: teacher.homeroomClassNames.join(", "),
        })
      : teacher.fullName;
  }

  return (
    <Select
      aria-label={label}
      value={value ?? ""}
      onChange={(event) => onChange(event.target.value || null)}
    >
      {emptyLabel ? <option value="">{emptyLabel}</option> : null}

      {teachers.map((teacher) => (
        <option
          key={teacher.id}
          value={teacher.id}
          disabled={!teacher.isActive && teacher.id !== value}
        >
          {describeTeacher(teacher)}
        </option>
      ))}
    </Select>
  );
}
