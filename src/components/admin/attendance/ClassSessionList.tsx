"use client";

import { useState } from "react";
import { Button, Caption, RowList } from "@/components/foundations";
import type { AdminAttendanceSession } from "@/features/attendance/types";
import { formatIsoDateLabel } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

const PAGE_SIZE = 30;

interface ClassSessionListProps {
  sessions: AdminAttendanceSession[];
}

/** Every recorded lesson, and by name who was not there. */
export function ClassSessionList({ sessions }: ClassSessionListProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.attendance;
  const [shownCount, setShownCount] = useState(PAGE_SIZE);

  function describeExceptions(session: AdminAttendanceSession): string {
    return session.exceptions
      .map(({ studentName, status, note }) => {
        const reason = [copy.statusWords[status], note]
          .filter(Boolean)
          .join(", ");

        return `${studentName} (${reason})`;
      })
      .join(", ");
  }

  return (
    <div className="space-y-6">
      <RowList>
        {sessions.slice(0, shownCount).map((session) => (
          <li
            key={session.sessionId}
            className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[7rem_minmax(0,1fr)_minmax(0,1fr)]"
          >
            <Caption>{formatIsoDateLabel(session.sessionDate, locale)}</Caption>

            <span className="min-w-0">
              <Caption tone="primary" emphasis className="block">
                {session.subjectName}
              </Caption>

              <Caption className="block wrap-break-word">
                {[session.teacherName, session.topicNote]
                  .filter(Boolean)
                  .join(". ")}
              </Caption>
            </span>

            <Caption
              tone={session.exceptions.length > 0 ? "primary" : "secondary"}
              className="min-w-0 wrap-break-word"
            >
              {describeExceptions(session) || copy.everyonePresent}
            </Caption>
          </li>
        ))}
      </RowList>

      {sessions.length > shownCount ? (
        <Button
          variant="secondary"
          onClick={() => setShownCount((count) => count + PAGE_SIZE)}
        >
          {fillCopy(dictionary.admin.people.showMore, {
            count: sessions.length - shownCount,
          })}
        </Button>
      ) : null}
    </div>
  );
}
