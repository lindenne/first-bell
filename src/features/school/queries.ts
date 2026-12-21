import { eq } from "drizzle-orm";
import { db } from "@/db";
import { schoolProfiles } from "@/db/schema";
import {
  DEFAULT_SCHOOL_PROFILE,
  SCHOOL_PROFILE_SINGLETON_ID,
  type SchoolProfileData,
} from "./types";

export async function getSchoolProfile(): Promise<SchoolProfileData> {
  try {
    const profileRow = await db.query.schoolProfiles.findFirst({
      where: eq(schoolProfiles.id, SCHOOL_PROFILE_SINGLETON_ID),
    });

    if (!profileRow) {
      return DEFAULT_SCHOOL_PROFILE;
    }

    const hasLogo = Boolean(profileRow.logoStorageKey && profileRow.logoMimeType);
    const logoUrl = hasLogo
      ? `/api/school-logo?v=${profileRow.updatedAt.getTime()}`
      : null;

    return {
      schoolName: profileRow.schoolName,
      shortName: profileRow.shortName,
      tagline: profileRow.tagline,
      npsn: profileRow.npsn,
      address: profileRow.address,
      logoUrl,
      hasLogo,
    };
  } catch {
    return DEFAULT_SCHOOL_PROFILE;
  }
}
