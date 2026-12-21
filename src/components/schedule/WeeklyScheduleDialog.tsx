"use client";

import { useState } from "react";
import {
  Caption,
  Dialog,
  DialogContent,
  FilterRow,
  Notice,
  RowLink,
  RowList,
} from "@/components/foundations";
import {
  getLessonDetail,
  getLessonHref,
  getLessonName,
} from "@/features/schedule/lesson-view";
import type {
  LessonAudience,
  ScheduleSlotItem,
} from "@/features/schedule/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { SCHEDULE_DAYS, type ScheduleDayOfWeek } from "@/lib/schedule";

interface WeeklyScheduleDialogProps {
  audience: LessonAudience;
  slots: ScheduleSlotItem[];
  initialDay: ScheduleDayOfWeek;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

/** Timetable for the whole week, one day at a time. */
export function WeeklyScheduleDialog({
  audience,
  slots,
  initialDay,
  isOpen,
  onOpenChange,
}: WeeklyScheduleDialogProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.schedule;
  const [selectedDay, setSelectedDay] = useState<ScheduleDayOfWeek | null>(null);

  const activeDay = selectedDay ?? initialDay;
  const daySlots = slots.filter((slot) => slot.dayOfWeek === activeDay);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        size="lg"
        title={copy.weeklyDialogTitle}
        closeLabel={dictionary.common.close}
      >
        <div className="min-h-64 space-y-5">
          <FilterRow
            label={copy.dayLabel}
            options={SCHEDULE_DAYS.map((day) => ({
              value: day,
              label: copy.shortDays[day],
              count: slots.filter((slot) => slot.dayOfWeek === day).length,
            }))}
            value={activeDay}
            onChange={setSelectedDay}
          />

          {daySlots.length === 0 ? (
            <Notice>{copy.emptyDayDescription}</Notice>
          ) : (
            <RowList>
              {daySlots.map((slot) => (
                <li key={slot.id}>
                  <RowLink href={getLessonHref(slot, audience)}>
                    <Caption className="w-12 shrink-0">{slot.startTime}</Caption>

                    <span className="min-w-0 flex-1">
                      <Caption
                        tone="primary"
                        emphasis
                        className="block truncate"
                      >
                        {getLessonName(slot, audience)}
                      </Caption>

                      <Caption className="block truncate">
                        {getLessonDetail(slot, audience)}
                      </Caption>
                    </span>

                    <Caption className="shrink-0">
                      {fillCopy(copy.untilTime, { time: slot.endTime })}
                    </Caption>
                  </RowLink>
                </li>
              ))}
            </RowList>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
