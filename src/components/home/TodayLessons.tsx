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
import {
  getLessonDetail,
  getLessonHref,
  getLessonName,
} from "@/features/schedule/lesson-view";
import type {
  LessonAudience,
  ScheduleSlotItem,
  TeachingDay,
} from "@/features/schedule/types";
import { useLocale } from "@/lib/i18n/context";
import { SCHEDULE_DAYS } from "@/lib/schedule";

interface TodayLessonsProps {
  audience: LessonAudience;
  teachingDay: TeachingDay | null;
  slots: ScheduleSlotItem[];
  now: Date | null;
}

export function TodayLessons({
  audience,
  teachingDay,
  slots,
  now,
}: TodayLessonsProps) {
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
                <RowLink href={getLessonHref(slot, audience)}>
                  <Caption className="w-12 shrink-0">{slot.startTime}</Caption>

                  <span className="min-w-0 flex-1">
                    <Caption
                      tone={hasEnded ? "secondary" : "primary"}
                      emphasis
                      className="block truncate"
                    >
                      {getLessonName(slot, audience)}
                    </Caption>

                    <Caption className="block truncate">
                      {getLessonDetail(slot, audience)}
                    </Caption>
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
        audience={audience}
        slots={slots}
        initialDay={today}
        isOpen={isWeekOpen}
        onOpenChange={setIsWeekOpen}
      />
    </section>
  );
}
