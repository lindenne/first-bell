import type { SchoolProfileData } from "./types";

/** Joins the optional NPSN and address into one line, or returns null without them. */
export function getSchoolDetailsLine({
  npsn,
  address,
}: SchoolProfileData): string | null {
  const details = [npsn ? `NPSN ${npsn}` : null, address].filter(Boolean);

  return details.length > 0 ? details.join(", ") : null;
}
