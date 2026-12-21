"use client";

import {
  Caption,
  RowButton,
  RowList,
  SectionTitle,
} from "@/components/foundations";
import type {
  ScheduleSlotItem,
  TimetableClash,
} from "@/features/schedule/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface ClashListProps {
  clashes: TimetableClash[];
  onOpen: (slot: ScheduleSlotItem) => void;
}

export function ClashList({ clashes, onOpen }: ClashListProps) {
  const copy = useLocale().dictionary.schedule;

  function describeLesson(slot: ScheduleSlotItem): string {
    return `${slot.className} ${slot.startTime}–${slot.endTime}`;
  }

  return (
    <section className="space-y-4">
      <SectionTitle>{copy.clashTitle}</SectionTitle>

      <RowList>
        {clashes.map(({ first, second }) => (
          <li key={`${first.id}${second.id}`}>
            <RowButton onClick={() => onOpen(second)}>
              <span className="min-w-0 flex-1">
                <Caption tone="danger" emphasis className="block">
                  {first.teacherName}
                </Caption>

                <Caption className="block">
                  {fillCopy(copy.clashDetail, {
                    day: copy.days[first.dayOfWeek],
                    first: describeLesson(first),
                    second: describeLesson(second),
                  })}
                </Caption>
              </span>

              <Caption tone="primary" emphasis>
                {copy.changeLesson}
              </Caption>
            </RowButton>
          </li>
        ))}
      </RowList>
    </section>
  );
}
