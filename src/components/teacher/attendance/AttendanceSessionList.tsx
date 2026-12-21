"use client";

import { Caption, RowButton, RowList } from "@/components/foundations";
import { describeCounts } from "@/features/attendance/roll-call";
import type { AttendanceSessionSummary } from "@/features/attendance/types";
import { formatIsoDateLabel } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";

interface AttendanceSessionListProps {
  sessions: AttendanceSessionSummary[];
  onOpenSession: (sessionDate: string) => void;
}

export function AttendanceSessionList({
  sessions,
  onOpenSession,
}: AttendanceSessionListProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.attendance;

  function describeExceptions(session: AttendanceSessionSummary): string {
    const exceptions = {
      present: 0,
      sick: session.sickCount,
      excused: session.excusedCount,
      absent: session.absentCount,
    };

    return describeCounts(exceptions, copy.statusWords) || copy.everyonePresent;
  }

  return (
    <RowList>
      {sessions.map((session) => (
        <li key={session.sessionId}>
          <RowButton onClick={() => onOpenSession(session.sessionDate)}>
            <span className="min-w-0 flex-1">
              <Caption tone="primary" emphasis className="block">
                {formatIsoDateLabel(session.sessionDate, locale)}
              </Caption>

              <Caption className="block truncate">
                {session.topicNote ?? copy.noTopic}
              </Caption>
            </span>

            <Caption className="shrink-0">{describeExceptions(session)}</Caption>
          </RowButton>
        </li>
      ))}
    </RowList>
  );
}
