"use client";

import {
  Caption,
  DataTable,
  RowList,
  SectionTitle,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/foundations";
import {
  ATTENDANCE_STATUSES,
  describeCounts,
} from "@/features/attendance/roll-call";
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

function getRowCounts(row: StudentAttendanceRecapRow) {
  return {
    present: row.presentCount,
    sick: row.sickCount,
    excused: row.excusedCount,
    absent: row.absentCount,
  };
}

function formatRate(rate: number | null): string {
  return rate === null ? "–" : `${rate}%`;
}

export function AttendanceRecap({
  rows,
  sessions,
  onOpenSession,
}: AttendanceRecapProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.attendance;

  if (sessions.length === 0) {
    return (
      <Caption className="block border-y border-border-default py-4">
        {copy.noSessionsInMonth}
      </Caption>
    );
  }

  return (
    <div className="space-y-12">
      <div className="hidden border-y border-border-default sm:block">
        <DataTable plain>
          <TableHead plain>
            <TableHeaderCell>{dictionary.teacher.studentColumn}</TableHeaderCell>
            <TableHeaderCell align="right">{copy.statusPresent}</TableHeaderCell>
            <TableHeaderCell align="right">{copy.statusSick}</TableHeaderCell>
            <TableHeaderCell align="right">{copy.statusExcused}</TableHeaderCell>
            <TableHeaderCell align="right">{copy.statusAbsent}</TableHeaderCell>
            <TableHeaderCell align="right">
              {copy.attendanceRateColumn}
            </TableHeaderCell>
          </TableHead>

          <TableBody>
            {rows.map((row) => {
              const counts = getRowCounts(row);
              const hasRepeatedAbsence =
                row.absentCount >= REPEATED_ABSENCE_COUNT;

              return (
                <TableRow key={row.studentId}>
                  <TableCell>
                    <Caption tone="primary" emphasis>
                      {row.studentName}
                    </Caption>
                  </TableCell>

                  {ATTENDANCE_STATUSES.map((status) => (
                    <TableCell key={status} align="right">
                      <Caption
                        tone={
                          status === "absent" && hasRepeatedAbsence
                            ? "danger"
                            : counts[status] > 0
                              ? "primary"
                              : "secondary"
                        }
                        emphasis={status === "absent" && hasRepeatedAbsence}
                        className="tabular-nums"
                      >
                        {counts[status]}
                      </Caption>
                    </TableCell>
                  ))}

                  <TableCell align="right">
                    <Caption tone="primary" emphasis className="tabular-nums">
                      {formatRate(row.attendanceRate)}
                    </Caption>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </DataTable>
      </div>

      <div className="sm:hidden">
        <RowList>
          {rows.map((row) => (
            <li
              key={row.studentId}
              className="flex items-center justify-between gap-4 py-4"
            >
              <div className="min-w-0">
                <Caption tone="primary" emphasis className="block truncate">
                  {row.studentName}
                </Caption>

                <Caption
                  tone={
                    row.absentCount >= REPEATED_ABSENCE_COUNT
                      ? "danger"
                      : "secondary"
                  }
                  className="block"
                >
                  {describeCounts(getRowCounts(row), copy.statusWords)}
                </Caption>
              </div>

              <Caption tone="primary" emphasis className="shrink-0 tabular-nums">
                {formatRate(row.attendanceRate)}
              </Caption>
            </li>
          ))}
        </RowList>
      </div>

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
