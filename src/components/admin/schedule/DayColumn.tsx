"use client";

import {
  Caption,
  RowButton,
  RowList,
  SectionTitle,
  TextButton,
} from "@/components/foundations";
import type { ScheduleSlotItem } from "@/features/schedule/types";
import { useLocale } from "@/lib/i18n/context";
import type { TimetableView } from "./types";

interface DayColumnProps {
  title: string;
  slots: ScheduleSlotItem[];
  view: TimetableView;
  clashingIds: Set<string>;
  isShownOnPhone: boolean;
  onOpen: (slot: ScheduleSlotItem) => void;
  onAdd?: () => void;
}

/** One school day. Six stand side by side on a desktop, one at a time below. */
export function DayColumn({
  title,
  slots,
  view,
  clashingIds,
  isShownOnPhone,
  onOpen,
  onAdd,
}: DayColumnProps) {
  const copy = useLocale().dictionary.schedule;

  return (
    <section
      className={`min-w-0 space-y-3 lg:block ${isShownOnPhone ? "" : "hidden"}`}
    >
      <SectionTitle>{title}</SectionTitle>

      {slots.length > 0 ? (
        <RowList>
          {slots.map((slot) => (
            <li key={slot.id}>
              <RowButton onClick={() => onOpen(slot)}>
                <span className="min-w-0 flex-1">
                  <Caption className="block">
                    {slot.startTime}–{slot.endTime}
                  </Caption>

                  <Caption
                    tone="primary"
                    emphasis
                    className="block wrap-break-word"
                  >
                    {view === "class"
                      ? slot.subjectName
                      : `${slot.className} ${slot.subjectName}`}
                  </Caption>

                  {view === "class" ? (
                    <Caption className="block wrap-break-word">
                      {slot.teacherName}
                    </Caption>
                  ) : null}

                  {slot.room ? (
                    <Caption className="block wrap-break-word">
                      {slot.room}
                    </Caption>
                  ) : null}

                  {clashingIds.has(slot.id) ? (
                    <Caption tone="danger" className="block">
                      {copy.clash}
                    </Caption>
                  ) : null}
                </span>
              </RowButton>
            </li>
          ))}
        </RowList>
      ) : (
        <Caption className="block border-y border-border-default py-4">
          {copy.noLessons}
        </Caption>
      )}

      {onAdd ? (
        <TextButton aria-label={`${copy.addLesson}, ${title}`} onClick={onAdd}>
          {copy.addLesson}
        </TextButton>
      ) : null}
    </section>
  );
}
