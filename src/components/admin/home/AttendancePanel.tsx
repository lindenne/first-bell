"use client";

import { ButtonLink } from "@/components/foundations";
import { PanelText, WallPanel } from "@/components/home/WallPanel";
import type { AdminTodayLesson } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface AttendancePanelProps {
  lessons: AdminTodayLesson[];
}

/** How much of today's attendance is in, written on the school wall. */
export function AttendancePanel({ lessons }: AttendancePanelProps) {
  const copy = useLocale().dictionary.admin.home;
  const recordedCount = lessons.filter((lesson) => lesson.hasAttendance).length;

  if (lessons.length === 0) {
    return (
      <WallPanel>
        <PanelText title={copy.noLessonsTitle} lead={copy.attendanceLead}>
          <div className="pt-4">
            <ButtonLink href="/admin/schedule" variant="light">
              {copy.openSchedule}
            </ButtonLink>
          </div>
        </PanelText>
      </WallPanel>
    );
  }

  return (
    <WallPanel progress={recordedCount / lessons.length}>
      <PanelText
        lead={copy.attendanceLead}
        title={fillCopy(copy.attendanceTitle, {
          count: recordedCount,
          total: lessons.length,
        })}
      >
        <div className="pt-4">
          <ButtonLink href="/admin/attendance" variant="light">
            {copy.openAttendance}
          </ButtonLink>
        </div>
      </PanelText>
    </WallPanel>
  );
}
