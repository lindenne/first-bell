import { describe, expect, it } from "vitest";
import { formatCountdown } from "@/features/exams/countdown";

describe("formatCountdown", () => {
  it("shows minutes and seconds, and hours only when needed", () => {
    expect(formatCountdown(545_900)).toBe("09:05");
    expect(formatCountdown(4_145_000)).toBe("1:09:05");
    expect(formatCountdown(-5)).toBe("00:00");
  });
});
