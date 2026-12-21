"use client";

import { StudentAttendanceTable } from "@/components/attendance/StudentAttendanceTable";
import { Caption, SectionTitle } from "@/components/foundations";
import type {
  AttendanceSessionSummary,
  StudentAttendanceRecapRow,
} from "@/features/attendance/types";
import { useLocale } from "@/lib/i18n/context";
import { AttendanceSessionList } from "./AttendanceSessionList";

interface AttendanceRecapProps {
  rows: StudentAttendanceRecapRow[];
  sessions: AttendanceSessionSummary[];
  onOpenSession: (sessionDate: string) => void;
}

const REPEATED_ABSENCE_COUNT = 3;

export function AttendanceRecap({
  rows,
  sessions,
  onOpenSession,
}: AttendanceRecapProps) {
  const copy = useLocale().dictionary.attendance;

  if (sessions.length === 0) {
    return (
      <Caption className="block border-y border-border-default py-4">
        {copy.noSessionsInMonth}
      </Caption>
    );
  }

  return (
    <div className="space-y-12">
      <StudentAttendanceTable
        rows={rows}
        isOftenAbsent={(row) => row.absentCount >= REPEATED_ABSENCE_COUNT}
      />

      <section className="space-y-5">
        <SectionTitle>{copy.recentSessionsTitle}</SectionTitle>

        <AttendanceSessionList
          sessions={sessions}
          onOpenSession={onOpenSession}
        />
      </section>
    </div>
  );
}
