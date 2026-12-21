"use client";

import { useState } from "react";
import {
  Caption,
  Dialog,
  DialogContent,
  Notice,
  RowList,
  SectionTitle,
  TextButton,
} from "@/components/foundations";
import type {
  AttendanceStatus,
  StudentPersonalAttendanceSummary,
} from "@/features/attendance/types";
import { formatIsoDateLabel } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface StudentAttendanceProps {
  summary: StudentPersonalAttendanceSummary;
}

export function StudentAttendance({ summary }: StudentAttendanceProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.student.home;
  const attendanceCopy = dictionary.attendance;
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const statusLabels: Record<AttendanceStatus, string> = {
    present: attendanceCopy.statusPresent,
    sick: attendanceCopy.statusSick,
    excused: attendanceCopy.statusExcused,
    absent: attendanceCopy.statusAbsent,
  };
  const exceptions: Array<{ status: AttendanceStatus; count: number }> = [
    { status: "sick", count: summary.sickCount },
    { status: "excused", count: summary.excusedCount },
    { status: "absent", count: summary.absentCount },
  ];

  return (
    <section className="space-y-5">
      <div className="flex items-baseline justify-between gap-4">
        <SectionTitle>{copy.attendanceTitle}</SectionTitle>

        {summary.recentHistory.length > 0 ? (
          <TextButton onClick={() => setIsHistoryOpen(true)}>
            {copy.history}
          </TextButton>
        ) : null}
      </div>

      {summary.totalSessions === 0 ? (
        <Notice>{copy.attendanceEmpty}</Notice>
      ) : (
        <div className="flex flex-wrap gap-x-5 gap-y-1 border-y border-border-default py-4">
          <Caption tone="primary" emphasis>
            {fillCopy(copy.attendancePresent, {
              present: summary.presentCount,
              total: summary.totalSessions,
            })}
          </Caption>

          {exceptions
            .filter(({ count }) => count > 0)
            .map(({ status, count }) => (
              <Caption
                key={status}
                tone={status === "absent" ? "danger" : "secondary"}
              >
                {count} {attendanceCopy.statusWords[status]}
              </Caption>
            ))}
        </div>
      )}

      <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
        <DialogContent
          title={attendanceCopy.historyDialogTitle}
          closeLabel={dictionary.common.close}
        >
          <RowList>
            {summary.recentHistory.map((record) => (
              <li key={record.recordId} className="flex gap-4 py-3.5">
                <span className="min-w-0 flex-1">
                  <Caption tone="primary" emphasis className="block">
                    {record.subjectName}
                  </Caption>

                  <Caption className="block">
                    {[formatIsoDateLabel(record.sessionDate, locale), record.note]
                      .filter(Boolean)
                      .join(". ")}
                  </Caption>
                </span>

                <Caption
                  tone={record.status === "absent" ? "danger" : "secondary"}
                  className="shrink-0"
                >
                  {statusLabels[record.status]}
                </Caption>
              </li>
            ))}
          </RowList>
        </DialogContent>
      </Dialog>
    </section>
  );
}
