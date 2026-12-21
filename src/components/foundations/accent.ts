import type { AccentTone } from "./types";

const ACCENT_CYCLE: AccentTone[] = ["orange", "blue", "green"];

export function getRotatedAccent(index: number): AccentTone {
  const normalizedIndex = Math.abs(index) % ACCENT_CYCLE.length;

  return ACCENT_CYCLE[normalizedIndex];
}
