"use client";

import { useState, useTransition } from "react";
import {
  Button,
  Caption,
  ChoiceGroup,
  EditorialTitle,
  Select,
} from "@/components/foundations";
import { saveAttendanceSessionAction } from "@/features/attendance/actions";
import { buildRollCallDraft } from "@/features/attendance/roll-call";
import type {
  RollCallDraft,
  TeacherClassAttendancePayload,
} from "@/features/attendance/types";
import type { TeacherRosterStudent } from "@/features/teacher/types";
import { downloadAttendanceCsv } from "@/lib/attendance-csv-download";
import { formatFullDate, formatMonthLabel } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { AttendanceRecap } from "./AttendanceRecap";
import { RollCall } from "./RollCall";
import { RollCallDateField } from "./RollCallDateField";
import type { AttendanceViewMode } from "./types";

interface TeacherAttendanceProps {
  roster: TeacherRosterStudent[];
  initialAttendance: TeacherClassAttendancePayload;
}

async function fetchAttendance(
  classSubjectId: string,
  month: string,
): Promise<TeacherClassAttendancePayload | null> {
  const query = new URLSearchParams({ classSubjectId, month });

  try {
    const response = await fetch(`/api/attendance?${query}`, {
      cache: "no-store",
    });

    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

export function TeacherAttendance({
  roster,
  initialAttendance,
}: TeacherAttendanceProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.attendance;

  const [attendance, setAttendance] = useState(initialAttendance);
  const [viewMode, setViewMode] = useState<AttendanceViewMode>("roll_call");
  const [selectedDate, setSelectedDate] = useState(initialAttendance.todayDate);
  // Kept per date so looking at another day never discards unsaved marks.
  const [changedDrafts, setChangedDrafts] = useState<
    Record<string, RollCallDraft>
  >({});
  const [hasSaveFailed, setHasSaveFailed] = useState(false);
  const [hasLoadFailed, setHasLoadFailed] = useState(false);
  const [isSaving, startSaving] = useTransition();
  const [isLoadingMonth, startLoadingMonth] = useTransition();

  const isRollCall = viewMode === "roll_call";
  const draft =
    changedDrafts[selectedDate] ??
    buildRollCallDraft(
      roster.map((student) => student.studentId),
      attendance.recordsByDate,
      selectedDate,
    );

  function handleDateChange(nextDate: string) {
    setSelectedDate(nextDate);
    setHasSaveFailed(false);
  }

  function handleDraftChange(nextDraft: RollCallDraft) {
    setChangedDrafts((current) => ({ ...current, [selectedDate]: nextDraft }));
    setHasSaveFailed(false);
  }

  function handleSave() {
    setHasSaveFailed(false);

    startSaving(async () => {
      const result = await saveAttendanceSessionAction({
        classSubjectId: attendance.classSubjectId,
        sessionDate: selectedDate,
        topicNote: draft.topicNote,
        entries: Object.entries(draft.statuses).map(([studentId, entry]) => ({
          studentId,
          ...entry,
        })),
      }).catch(() => ({ ok: false }));

      if (!result.ok) {
        setHasSaveFailed(true);

        return;
      }

      const refreshed = await fetchAttendance(
        attendance.classSubjectId,
        selectedDate.slice(0, 7),
      );

      // The save already worked, so a failed refresh must not look like lost marks.
      setAttendance(
        (current) =>
          refreshed ?? {
            ...current,
            recordsByDate: { ...current.recordsByDate, [selectedDate]: draft },
          },
      );
      setChangedDrafts((current) => {
        const remainingDrafts = { ...current };
        delete remainingDrafts[selectedDate];

        return remainingDrafts;
      });
    });
  }

  function handleMonthChange(nextMonth: string) {
    startLoadingMonth(async () => {
      const nextAttendance = await fetchAttendance(
        attendance.classSubjectId,
        nextMonth,
      );

      setHasLoadFailed(nextAttendance === null);
      setAttendance((current) => nextAttendance ?? current);
    });
  }

  function handleOpenSession(sessionDate: string) {
    handleDateChange(sessionDate);
    setViewMode("roll_call");
  }

  if (roster.length === 0) {
    return (
      <Caption className="block border-y border-border-default py-4">
        {copy.noStudents}
      </Caption>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <EditorialTitle>
          {isRollCall
            ? formatFullDate(new Date(`${selectedDate}T00:00:00`), locale)
            : formatMonthLabel(attendance.month, locale)}
        </EditorialTitle>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <ChoiceGroup
            name="attendance-view"
            label={copy.tabLabel}
            options={[
              { value: "roll_call", label: copy.rollCallMode },
              { value: "recap", label: copy.recapMode },
            ]}
            value={viewMode}
            onChange={setViewMode}
          />

          {isRollCall ? (
            <RollCallDateField
              label={copy.dateLabel}
              value={selectedDate}
              todayDate={attendance.todayDate}
              disabled={isSaving}
              onChange={handleDateChange}
            />
          ) : (
            <div className="flex items-center gap-3">
              <Select
                aria-label={copy.monthLabel}
                value={attendance.month}
                disabled={isLoadingMonth}
                onChange={(event) => handleMonthChange(event.target.value)}
                className="sm:w-48"
              >
                {attendance.availableMonths.map((monthKey) => (
                  <option key={monthKey} value={monthKey}>
                    {formatMonthLabel(monthKey, locale)}
                  </option>
                ))}
              </Select>

              <Button
                variant="secondary"
                disabled={attendance.sessions.length === 0}
                onClick={() => downloadAttendanceCsv(attendance, dictionary)}
                className="shrink-0"
              >
                {dictionary.teacher.exportCsvAction}
              </Button>
            </div>
          )}
        </div>
      </div>

      {!isRollCall && hasLoadFailed ? (
        <Caption tone="danger" role="alert" className="block">
          {copy.loadFailed}
        </Caption>
      ) : null}

      {isRollCall ? (
        <RollCall
          roster={roster}
          draft={draft}
          isRecorded={selectedDate in attendance.recordsByDate}
          isChanged={selectedDate in changedDrafts}
          isSaving={isSaving}
          hasSaveFailed={hasSaveFailed}
          onChange={handleDraftChange}
          onSave={handleSave}
        />
      ) : (
        <AttendanceRecap
          rows={attendance.recapRows}
          sessions={attendance.sessions}
          onOpenSession={handleOpenSession}
        />
      )}
    </div>
  );
}
