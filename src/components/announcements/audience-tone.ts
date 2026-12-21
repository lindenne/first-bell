import type { AccentTone } from "@/components/foundations";
import type { AnnouncementAudience } from "@/features/announcements/types";

export function getAudienceTone(audience: AnnouncementAudience): AccentTone {
  if (audience === "all") {
    return "orange";
  }

  if (audience === "teachers") {
    return "blue";
  }

  return "green";
}
