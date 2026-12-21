import { parseTimeToMinutes, type ScheduleDayOfWeek } from "@/lib/schedule";
import type { ScheduleSlotItem } from "./types";

export interface LessonTime {
  startTime: string;
  endTime: string;
}

const FIRST_LESSON: LessonTime = { startTime: "07:30", endTime: "08:50" };
const LAST_MINUTE_OF_DAY = 23 * 60 + 59;
const MAX_SUGGESTIONS = 6;

function formatMinutes(totalMinutes: number): string {
  const minutes = Math.min(totalMinutes, LAST_MINUTE_OF_DAY);
  const hourText = String(Math.floor(minutes / 60)).padStart(2, "0");
  const minuteText = String(minutes % 60).padStart(2, "0");

  return `${hourText}:${minuteText}`;
}

/** Continues where the day of this class ends, for a lesson of the same length. */
export function getNextLessonTime(daySlots: LessonTime[]): LessonTime {
  const lastSlot = daySlots
    .toSorted((firstSlot, secondSlot) =>
      firstSlot.endTime.localeCompare(secondSlot.endTime),
    )
    .at(-1);

  if (!lastSlot) {
    return FIRST_LESSON;
  }

  const startMinutes = parseTimeToMinutes(lastSlot.startTime) ?? 0;
  const endMinutes = parseTimeToMinutes(lastSlot.endTime) ?? 0;

  return {
    startTime: lastSlot.endTime,
    endTime: formatMinutes(endMinutes * 2 - startMinutes),
  };
}

/**
 * Lesson hours other classes already use that day. Classes share the same bell,
 * so these are usually the hours an admin is about to type.
 */
export function getUsualLessonTimes(
  slots: ScheduleSlotItem[],
  dayOfWeek: ScheduleDayOfWeek,
  classId: string,
): LessonTime[] {
  const takenStarts = new Set(
    slots
      .filter((slot) => slot.dayOfWeek === dayOfWeek && slot.classId === classId)
      .map((slot) => slot.startTime),
  );
  const timesByKey = new Map(
    slots
      .filter(
        (slot) =>
          slot.dayOfWeek === dayOfWeek && !takenStarts.has(slot.startTime),
      )
      .map(({ startTime, endTime }): [string, LessonTime] => [
        `${startTime}${endTime}`,
        { startTime, endTime },
      ]),
  );

  return Array.from(timesByKey.entries())
    .sort(([firstKey], [secondKey]) => firstKey.localeCompare(secondKey))
    .slice(0, MAX_SUGGESTIONS)
    .map(([, lessonTime]) => lessonTime);
}
