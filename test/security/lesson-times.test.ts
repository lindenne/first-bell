import { describe, expect, it } from "vitest";
import {
  getNextLessonTime,
  getUsualLessonTimes,
} from "@/features/schedule/lesson-times";
import type { ScheduleSlotItem } from "@/features/schedule/types";

function buildSlot(
  classId: string,
  startTime: string,
  endTime: string,
): ScheduleSlotItem {
  return {
    id: `${classId}${startTime}`,
    classSubjectId: "math",
    classId,
    className: classId,
    subjectName: "Math",
    subjectCode: "MATH",
    teacherId: "sari",
    teacherName: "Sari",
    dayOfWeek: 1,
    startTime,
    endTime,
    room: null,
  };
}

describe("hours suggested for a new lesson", () => {
  it("continues after the last lesson with the same length", () => {
    expect(
      getNextLessonTime([
        { startTime: "09:00", endTime: "10:20" },
        { startTime: "07:30", endTime: "09:00" },
      ]),
    ).toEqual({ startTime: "10:20", endTime: "11:40" });
    expect(getNextLessonTime([]).startTime).toBe("07:30");
  });

  it("offers hours of other classes that this class has not used", () => {
    const slots = [
      buildSlot("7B", "09:15", "10:45"),
      buildSlot("7B", "07:30", "09:00"),
      buildSlot("7C", "09:15", "10:45"),
      buildSlot("7A", "07:30", "09:00"),
    ];

    expect(getUsualLessonTimes(slots, 1, "7A")).toEqual([
      { startTime: "09:15", endTime: "10:45" },
    ]);
    expect(getUsualLessonTimes(slots, 2, "7A")).toEqual([]);
  });
});
