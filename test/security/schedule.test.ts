import { describe, expect, it } from "vitest";
import {
  doTimeRangesOverlap,
  isValidTimeRange,
  parseTimeToMinutes,
} from "@/lib/schedule";
import { createScheduleSlotSchema } from "@/lib/validators";

describe("Schedule time parsing and overlap detection", () => {
  it("parses valid 24h HH:MM times and rejects invalid values", () => {
    expect(parseTimeToMinutes("07:30")).toBe(450);
    expect(parseTimeToMinutes("12:00")).toBe(720);
    expect(parseTimeToMinutes("24:00")).toBeNull();
    expect(parseTimeToMinutes("7:30")).toBeNull();
    expect(isValidTimeRange("07:30", "09:00")).toBe(true);
    expect(isValidTimeRange("09:00", "09:00")).toBe(false);
    expect(isValidTimeRange("10:00", "09:00")).toBe(false);
  });

  it("detects overlapping ranges while allowing back-to-back adjacent slots", () => {
    expect(doTimeRangesOverlap("07:30", "09:00", "08:30", "10:00")).toBe(true);
    expect(doTimeRangesOverlap("07:30", "09:00", "07:30", "09:00")).toBe(true);
    expect(doTimeRangesOverlap("07:30", "09:00", "09:00", "10:30")).toBe(false);
    expect(doTimeRangesOverlap("07:30", "09:00", "09:15", "10:45")).toBe(false);
  });

  it("validates Mon to Sat day range and start before end in schema", () => {
    const validSat = createScheduleSlotSchema.safeParse({
      classSubjectId: "550e8400-e29b-41d4-a716-446655440000",
      dayOfWeek: 6,
      startTime: "07:30",
      endTime: "09:00",
      room: "Room 7A",
    });
    expect(validSat.success).toBe(true);

    const invalidSunday = createScheduleSlotSchema.safeParse({
      classSubjectId: "550e8400-e29b-41d4-a716-446655440000",
      dayOfWeek: 7,
      startTime: "07:30",
      endTime: "09:00",
    });
    expect(invalidSunday.success).toBe(false);

    const reversedTimes = createScheduleSlotSchema.safeParse({
      classSubjectId: "550e8400-e29b-41d4-a716-446655440000",
      dayOfWeek: 1,
      startTime: "10:00",
      endTime: "09:00",
    });
    expect(reversedTimes.success).toBe(false);
  });
});
