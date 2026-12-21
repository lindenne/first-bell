"use client";

import { useState } from "react";
import {
  Caption,
  Dialog,
  DialogContent,
  FilterPills,
  Muted,
  RowLink,
  RowList,
} from "@/components/foundations";
import type { ScheduleSlotItem } from "@/features/schedule/types";
import { useLocale } from "@/lib/i18n/context";
import { SCHEDULE_DAYS, type ScheduleDayOfWeek } from "@/lib/schedule";

interface WeeklyScheduleDialogProps {
  slots: ScheduleSlotItem[];
  initialDay: ScheduleDayOfWeek;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

/** Teacher timetable for the whole week, one day at a time. */
export function WeeklyScheduleDialog({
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
          <FilterPills
            contained
            options={SCHEDULE_DAYS.map((day) => ({
              value: day,
              label: copy.shortDays[day],
            }))}
            value={activeDay}
            onChange={setSelectedDay}
          />

          {daySlots.length === 0 ? (
            <Muted>{copy.emptyDayDescription}</Muted>
          ) : (
            <RowList>
              {daySlots.map((slot) => (
                <li key={slot.id}>
                  <RowLink href={`/teacher/classes/${slot.classSubjectId}`}>
                    <Caption className="w-28 shrink-0">
                      {slot.startTime} – {slot.endTime}
                    </Caption>

                    <Caption tone="primary" emphasis className="min-w-0 flex-1">
                      {slot.className} {slot.subjectName}
                    </Caption>

                    <Caption>{slot.room}</Caption>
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
