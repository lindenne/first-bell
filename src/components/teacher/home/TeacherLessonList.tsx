"use client";

import { useState } from "react";
import {
  Caption,
  RowLink,
  RowList,
  SectionTitle,
  TextButton,
} from "@/components/foundations";
import { WeeklyScheduleDialog } from "@/components/schedule/WeeklyScheduleDialog";
import type { ScheduleSlotItem, TeachingDay } from "@/features/schedule/types";
import { useLocale } from "@/lib/i18n/context";
import { SCHEDULE_DAYS } from "@/lib/schedule";

interface TeacherLessonListProps {
  teachingDay: TeachingDay | null;
  slots: ScheduleSlotItem[];
  now: Date | null;
}

export function TeacherLessonList({
  teachingDay,
  slots,
  now,
}: TeacherLessonListProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.teacher.home;
  const [isWeekOpen, setIsWeekOpen] = useState(false);

  const todaySlots = teachingDay?.todaySlots ?? [];
  const today = SCHEDULE_DAYS.find((day) => day === now?.getDay()) ?? 1;

  function getStatus(slot: ScheduleSlotItem): string | null {
    if (slot.id === teachingDay?.currentSlot?.id) {
      return copy.statusNow;
    }

    return slot.id === teachingDay?.nextSlot?.id ? copy.statusNext : null;
  }

  return (
    <section className="space-y-5">
      <div className="flex items-baseline justify-between gap-4">
        <SectionTitle>{copy.lessonsTitle}</SectionTitle>

        {slots.length > 0 ? (
          <TextButton onClick={() => setIsWeekOpen(true)}>
            {copy.fullWeek}
          </TextButton>
        ) : null}
      </div>

      {todaySlots.length > 0 ? (
        <RowList>
          {todaySlots.map((slot) => {
            const hasEnded = teachingDay?.endedSlotIds.includes(slot.id);

            return (
              <li key={slot.id}>
                <RowLink href={`/teacher/classes/${slot.classSubjectId}`}>
                  <Caption className="w-12 shrink-0">{slot.startTime}</Caption>

                  <span className="min-w-0 flex-1">
                    <Caption
                      tone={hasEnded ? "secondary" : "primary"}
                      emphasis
                      className="block truncate"
                    >
                      {slot.className} {slot.subjectName}
                    </Caption>

                    <Caption className="block truncate">{slot.room}</Caption>
                  </span>

                  <Caption tone="primary" emphasis>
                    {getStatus(slot)}
                  </Caption>
                </RowLink>
              </li>
            );
          })}
        </RowList>
      ) : null}

      {teachingDay && todaySlots.length === 0 ? (
        <Caption className="block border-y border-border-default py-4">
          {dictionary.schedule.noClassesToday}
        </Caption>
      ) : null}

      <WeeklyScheduleDialog
        slots={slots}
        initialDay={today}
        isOpen={isWeekOpen}
        onOpenChange={setIsWeekOpen}
      />
    </section>
  );
}
