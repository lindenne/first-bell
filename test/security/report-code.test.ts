import { describe, expect, it } from "vitest";
import {
  generateTrackingCode,
  hashTrackingCode,
  normalizeTrackingCode,
} from "@/lib/report-code";
import { submitBullyingReportSchema } from "@/lib/validators";

describe("Anonymous report tracking code and anti-spam validation", () => {
  it("generates uppercase SAFE-XXXX-XXXX tracking codes without ambiguous characters", () => {
    const firstCode = generateTrackingCode();
    const secondCode = generateTrackingCode();

    expect(firstCode).toMatch(/^SAFE-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(secondCode).toMatch(/^SAFE-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(firstCode).not.toBe(secondCode);
    expect(firstCode).not.toMatch(/[01IO]/);
  });

  it("normalizes whitespace and casing before hashing tracking codes", () => {
    const rawCode = "  safe-ab34-cd56  ";
    const normalized = normalizeTrackingCode(rawCode);

    expect(normalized).toBe("SAFE-AB34-CD56");
    expect(hashTrackingCode(rawCode)).toBe(hashTrackingCode("SAFE-AB34-CD56"));
    expect(hashTrackingCode("SAFE-AB34-CD56")).toHaveLength(64);
    expect(hashTrackingCode("SAFE-AB34-CD56")).not.toBe("SAFE-AB34-CD56");
  });

  it("blocks short low-effort reports and unconfirmed honesty pledges", () => {
    const tooShortResult = submitBullyingReportSchema.safeParse({
      category: "verbal",
      location: "Hallway",
      description: "Someone teased me",
      honestyConfirmed: true,
    });

    expect(tooShortResult.success).toBe(false);

    const unconfirmedResult = submitBullyingReportSchema.safeParse({
      category: "cyber",
      location: "Class chat group",
      description:
        "A student repeatedly posted edited photos of a classmate in the group chat after school.",
      honestyConfirmed: false,
    });

    expect(unconfirmedResult.success).toBe(false);

    const validResult = submitBullyingReportSchema.safeParse({
      category: "physical",
      location: "Near the school canteen",
      incidentDate: "Today at recess",
      description:
        "An older student pushed a seventh grader near the canteen stairs and took their lunch money.",
      honestyConfirmed: true,
    });

    expect(validResult.success).toBe(true);
  });
});
