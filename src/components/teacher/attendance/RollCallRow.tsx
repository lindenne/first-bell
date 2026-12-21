"use client";

import {
  Caption,
  ChoiceGroup,
  Input,
  type ChoiceOption,
} from "@/components/foundations";
import { ATTENDANCE_STATUSES } from "@/features/attendance/roll-call";
import type {
  AttendanceStatus,
  RollCallEntry,
} from "@/features/attendance/types";
import type { TeacherRosterStudent } from "@/features/teacher/types";
import { useLocale } from "@/lib/i18n/context";

interface RollCallRowProps {
  student: TeacherRosterStudent;
  entry: RollCallEntry;
  disabled: boolean;
  onChange: (nextEntry: RollCallEntry) => void;
}

const STATUS_EMPHASIS: Record<AttendanceStatus, ChoiceOption<string>["emphasis"]> = {
  present: "quiet",
  sick: "strong",
  excused: "strong",
  absent: "danger",
};

export function RollCallRow({
  student,
  entry,
  disabled,
  onChange,
}: RollCallRowProps) {
  const copy = useLocale().dictionary.attendance;
  const statusLabels: Record<AttendanceStatus, string> = {
    present: copy.statusPresent,
    sick: copy.statusSick,
    excused: copy.statusExcused,
    absent: copy.statusAbsent,
  };

  function handleStatusChange(nextStatus: AttendanceStatus) {
    onChange({
      status: nextStatus,
      note: nextStatus === "present" ? "" : entry.note,
    });
  }

  return (
    <li className="space-y-3 py-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <Caption tone="primary" emphasis className="block truncate">
            {student.fullName}
          </Caption>

          <Caption className="block">{student.username}</Caption>
        </div>

        <ChoiceGroup
          name={`attendance-${student.studentId}`}
          label={student.fullName}
          options={ATTENDANCE_STATUSES.map((status) => ({
            value: status,
            label: statusLabels[status],
            emphasis: STATUS_EMPHASIS[status],
          }))}
          value={entry.status}
          disabled={disabled}
          onChange={handleStatusChange}
          className="sm:w-96"
        />
      </div>

      {entry.status !== "present" ? (
        <Input
          compact
          maxLength={160}
          aria-label={`${copy.noteLabel}, ${student.fullName}`}
          value={entry.note}
          disabled={disabled}
          onChange={(event) => onChange({ ...entry, note: event.target.value })}
          placeholder={copy.studentNotePlaceholder}
          className="sm:ml-auto sm:block sm:max-w-96"
        />
      ) : null}
    </li>
  );
}
