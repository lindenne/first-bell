import { describe, expect, it } from "vitest";
import {
  buildRollCallDraft,
  countStatuses,
  describeCounts,
  isRollCallDate,
} from "@/features/attendance/roll-call";

const words = {
  present: "present",
  sick: "sick",
  excused: "excused",
  absent: "absent",
};

const recordsByDate = {
  "2026-12-14": {
    topicNote: "Fractions",
    statuses: { alya: { status: "sick" as const, note: "Fever" } },
  },
};

describe("roll call", () => {
  it("starts an unrecorded day with everyone present", () => {
    const draft = buildRollCallDraft(["alya", "bima"], {}, "2026-12-21");

    expect(draft.topicNote).toBe("");
    expect(countStatuses(draft).present).toBe(2);
  });

  it("restores a saved day and defaults students who joined later", () => {
    const draft = buildRollCallDraft(
      ["alya", "bima"],
      recordsByDate,
      "2026-12-14",
    );

    expect(draft.topicNote).toBe("Fractions");
    expect(draft.statuses.alya).toEqual({ status: "sick", note: "Fever" });
    expect(draft.statuses.bima.status).toBe("present");
  });

  it("describes only the groups that have students", () => {
    const counts = { present: 28, sick: 1, excused: 0, absent: 2 };

    expect(describeCounts(counts, words)).toBe("28 present, 1 sick, 2 absent");
  });

  it("rejects future, empty and half typed dates", () => {
    expect(isRollCallDate("2026-12-21", "2026-12-21")).toBe(true);
    expect(isRollCallDate("2026-12-22", "2026-12-21")).toBe(false);
    expect(isRollCallDate("0002-12-21", "2026-12-21")).toBe(false);
    expect(isRollCallDate("", "2026-12-21")).toBe(false);
  });
});
