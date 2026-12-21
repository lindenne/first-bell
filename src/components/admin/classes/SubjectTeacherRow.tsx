"use client";

import { Caption } from "@/components/foundations";
import type {
  AdminClassSubject,
  AdminTeacherOption,
} from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { TeacherSelect } from "./TeacherSelect";

interface SubjectTeacherRowProps {
  subject: AdminClassSubject;
  teachers: AdminTeacherOption[];
  teacherId: string | null;
  onChange: (teacherId: string | null) => void;
}

export function SubjectTeacherRow({
  subject,
  teachers,
  teacherId,
  onChange,
}: SubjectTeacherRowProps) {
  const copy = useLocale().dictionary.admin.classPage;
  const isBeingRemoved = subject.teacherId !== null && teacherId === null;

  return (
    <li className="grid gap-x-8 gap-y-2 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] sm:items-center">
      <div className="min-w-0">
        <Caption tone="primary" emphasis className="block">
          {subject.subjectName}
        </Caption>

        {isBeingRemoved ? (
          <Caption tone="danger" className="block">
            {subject.isScheduled ? copy.removedWithSchedule : copy.removed}
          </Caption>
        ) : null}

        {subject.isUsed ? (
          <Caption className="block">{copy.subjectInUse}</Caption>
        ) : null}
      </div>

      <TeacherSelect
        label={subject.subjectName}
        emptyLabel={subject.isUsed ? undefined : copy.notTaught}
        teachers={teachers}
        value={teacherId}
        onChange={onChange}
      />
    </li>
  );
}
