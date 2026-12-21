import { describe, expect, it } from "vitest";
import { getTeachingDay } from "@/features/schedule/teaching-day";
import type { ScheduleSlotItem } from "@/features/schedule/types";
import type { ScheduleDayOfWeek } from "@/lib/schedule";

function createSlot(
  id: string,
  dayOfWeek: ScheduleDayOfWeek,
  startTime: string,
  endTime: string,
): ScheduleSlotItem {
  return {
    id,
    dayOfWeek,
    startTime,
    endTime,
    classSubjectId: id,
    classId: id,
    className: "7A",
    subjectName: "Mathematics",
    subjectCode: "MATH",
    teacherId: "teacher",
    teacherName: "Teacher",
    room: null,
  };
}

// 21 December 2026 is a Monday.
function mondayAt(hours: number, minutes: number): Date {
  return new Date(2026, 11, 21, hours, minutes);
}

const slots = [
  createSlot("late", 1, "09:15", "10:45"),
  createSlot("early", 1, "07:30", "09:00"),
  createSlot("wednesday", 3, "08:00", "09:00"),
];

describe("getTeachingDay", () => {
  it("finds the lesson that is on now and how far along it is", () => {
    const day = getTeachingDay(slots, mondayAt(8, 15));

    expect(day.currentSlot?.id).toBe("early");
    expect(day.nextSlot?.id).toBe("late");
    expect(day.progress).toBeCloseTo(0.5);
  });

  it("treats the end time as a break until the next lesson", () => {
    const day = getTeachingDay(slots, mondayAt(9, 0));

    expect(day.currentSlot).toBeNull();
    expect(day.nextSlot?.id).toBe("late");
    expect(day.endedSlotIds).toEqual(["early"]);
  });

  it("points to the next teaching day after the last lesson", () => {
    const day = getTeachingDay(slots, mondayAt(15, 0));

    expect(day.nextSlot).toBeNull();
    expect(day.upcomingSlot?.id).toBe("wednesday");
  });

  it("wraps past Sunday to the same weekday next week", () => {
    const day = getTeachingDay([slots[1]], mondayAt(15, 0));

    expect(day.upcomingSlot?.id).toBe("early");
  });

  it("handles an empty timetable", () => {
    const day = getTeachingDay([], mondayAt(8, 0));

    expect(day.todaySlots).toEqual([]);
    expect(day.upcomingSlot).toBeNull();
  });
});
