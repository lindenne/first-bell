import { doTimeRangesOverlap } from "@/lib/schedule";
import type { ScheduleSlotItem, TimetableClash } from "./types";

/**
 * The timetable refuses a clash when a lesson is added, but giving a lesson to
 * another teacher afterwards can still create one.
 */
export function findTimetableClashes(
  slots: ScheduleSlotItem[],
): TimetableClash[] {
  return slots.flatMap((first, slotIndex) =>
    slots
      .slice(slotIndex + 1)
      .filter(
        (second) =>
          second.teacherId === first.teacherId &&
          second.dayOfWeek === first.dayOfWeek &&
          doTimeRangesOverlap(
            first.startTime,
            first.endTime,
            second.startTime,
            second.endTime,
          ),
      )
      .map((second) => ({ first, second })),
  );
}
