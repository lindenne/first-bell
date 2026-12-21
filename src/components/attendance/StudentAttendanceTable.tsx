"use client";

import {
  Caption,
  DataTable,
  RowList,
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
import type { StudentAttendanceRecapRow } from "@/features/attendance/types";
import { useLocale } from "@/lib/i18n/context";

interface StudentAttendanceTableProps<RowType> {
  rows: RowType[];
  isOftenAbsent: (row: RowType) => boolean;
}

function getRowCounts(row: StudentAttendanceRecapRow) {
  return {
    present: row.presentCount,
    sick: row.sickCount,
    excused: row.excusedCount,
    absent: row.absentCount,
  };
}

export function formatRate(rate: number | null): string {
  return rate === null ? "–" : `${rate}%`;
}

/** Attendance of a month per student. A table on wide screens, a list below. */
export function StudentAttendanceTable<
  RowType extends StudentAttendanceRecapRow,
>({ rows, isOftenAbsent }: StudentAttendanceTableProps<RowType>) {
  const { dictionary } = useLocale();
  const copy = dictionary.attendance;

  return (
    <>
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
              const hasRepeatedAbsence = isOftenAbsent(row);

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
                    isOftenAbsent(row)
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
    </>
  );
}
