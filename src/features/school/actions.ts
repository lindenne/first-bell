"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { schoolProfiles } from "@/db/schema";
import type { ActionResult } from "@/features/types";
import { requireRole } from "@/lib/auth";
import { deleteUnusedFiles } from "@/lib/stored-files";
import { updateSchoolProfileSchema } from "@/lib/validators";
import {
  DEFAULT_SCHOOL_PROFILE,
  SCHOOL_PROFILE_SINGLETON_ID,
} from "./types";

export async function updateSchoolProfileAction(input: {
  schoolName: string;
  npsn?: string;
  address?: string;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = updateSchoolProfileSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid school profile data.",
    };
  }

  await db
    .insert(schoolProfiles)
    .values({
      id: SCHOOL_PROFILE_SINGLETON_ID,
      schoolName: parsed.data.schoolName,
      shortName: DEFAULT_SCHOOL_PROFILE.shortName,
      npsn: parsed.data.npsn,
      address: parsed.data.address,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: schoolProfiles.id,
      set: {
        schoolName: parsed.data.schoolName,
        npsn: parsed.data.npsn,
        address: parsed.data.address,
        updatedAt: new Date(),
      },
    });

  revalidatePath("/", "layout");

  return { ok: true };
}

export async function removeSchoolLogoAction(): Promise<ActionResult> {
  await requireRole("admin");

  const existing = await db.query.schoolProfiles.findFirst({
    where: eq(schoolProfiles.id, SCHOOL_PROFILE_SINGLETON_ID),
  });

  if (existing) {
    await db
      .update(schoolProfiles)
      .set({
        logoStorageKey: null,
        logoMimeType: null,
        updatedAt: new Date(),
      })
      .where(eq(schoolProfiles.id, SCHOOL_PROFILE_SINGLETON_ID));

    if (existing.logoStorageKey) {
      await deleteUnusedFiles([existing.logoStorageKey]);
    }
  } else {
    await db.insert(schoolProfiles).values({
      id: SCHOOL_PROFILE_SINGLETON_ID,
      schoolName: DEFAULT_SCHOOL_PROFILE.schoolName,
      shortName: DEFAULT_SCHOOL_PROFILE.shortName,
      updatedAt: new Date(),
    });
  }

  revalidatePath("/", "layout");

  return { ok: true };
}
