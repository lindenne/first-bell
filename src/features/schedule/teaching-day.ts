import { parseTimeToMinutes, SCHEDULE_DAYS } from "@/lib/schedule";
import type { ScheduleSlotItem, TeachingDay } from "./types";

const DAYS_PER_WEEK = 7;

function getStartMinutes(slot: ScheduleSlotItem): number {
  return parseTimeToMinutes(slot.startTime) ?? 0;
}

function getEndMinutes(slot: ScheduleSlotItem): number {
  return parseTimeToMinutes(slot.endTime) ?? 0;
}

/** Splits a weekly timetable into what is on now, next today, and next after today. */
export function getTeachingDay(
  slots: ScheduleSlotItem[],
  now: Date,
): TeachingDay {
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const today = now.getDay();
  const sortedSlots = [...slots].sort(
    (firstSlot, secondSlot) =>
      getStartMinutes(firstSlot) - getStartMinutes(secondSlot),
  );
  const todaySlots = sortedSlots.filter((slot) => slot.dayOfWeek === today);

  const currentSlot =
    todaySlots.find(
      (slot) =>
        getStartMinutes(slot) <= nowMinutes && nowMinutes < getEndMinutes(slot),
    ) ?? null;
  const nextSlot =
    todaySlots.find((slot) => getStartMinutes(slot) > nowMinutes) ?? null;

  // Look up to a full week ahead so a teacher with one weekly lesson still sees it.
  const upcomingDay = Array.from(
    { length: DAYS_PER_WEEK },
    (_, dayOffset) => (today + dayOffset + 1) % DAYS_PER_WEEK,
  ).find(
    (day) =>
      SCHEDULE_DAYS.some((scheduleDay) => scheduleDay === day) &&
      sortedSlots.some((slot) => slot.dayOfWeek === day),
  );
  const upcomingSlot =
    sortedSlots.find((slot) => slot.dayOfWeek === upcomingDay) ?? null;

  const endedSlotIds = todaySlots
    .filter((slot) => getEndMinutes(slot) <= nowMinutes)
    .map((slot) => slot.id);

  const progress = currentSlot
    ? (nowMinutes - getStartMinutes(currentSlot)) /
      (getEndMinutes(currentSlot) - getStartMinutes(currentSlot))
    : 0;

  return {
    todaySlots,
    currentSlot,
    nextSlot,
    upcomingSlot,
    endedSlotIds,
    progress,
  };
}
