import { describe, expect, it } from "vitest";
import { fillCopy } from "@/lib/i18n/fill-copy";

describe("filling gaps in a sentence", () => {
  it("fills names and leaves unknown gaps visible", () => {
    expect(fillCopy("{name} in {class}", { name: "Bima" })).toBe(
      "Bima in {class}",
    );
  });

  it("picks the English word that fits the number", () => {
    const template = "Add {count:student:students} to {class}";

    expect(fillCopy(template, { count: 1, class: "7A" })).toBe(
      "Add 1 student to 7A",
    );
    expect(fillCopy(template, { count: 0, class: "7A" })).toBe(
      "Add 0 students to 7A",
    );
  });
});
