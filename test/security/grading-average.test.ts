import { describe, expect, it } from "vitest";
import {
  getAveragePercent,
  getScorePercent,
} from "@/features/grading/average";

describe("score averages", () => {
  it("weighs a 10 point quiz the same as 100 point homework", () => {
    expect(
      getAveragePercent([
        { score: 9, maxScore: 10 },
        { score: 80, maxScore: 100 },
      ]),
    ).toBe(85);
  });

  it("counts a zero but skips work without a score", () => {
    expect(
      getAveragePercent([
        { score: 0, maxScore: 10 },
        { score: 100, maxScore: 100 },
        { score: null, maxScore: 100 },
      ]),
    ).toBe(50);
  });

  it("has no average without graded work", () => {
    expect(getAveragePercent([])).toBeNull();
    expect(getAveragePercent([{ score: null, maxScore: 100 }])).toBeNull();
    expect(getScorePercent({ score: 5, maxScore: 0 })).toBeNull();
  });
});
