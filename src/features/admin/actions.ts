"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { academicYears, subjects } from "@/db/schema";
import type { ActionResult } from "@/features/types";
import { isValidUuid } from "@/lib/access";
import { requireRole } from "@/lib/auth";
import { createAcademicYearSchema, createSubjectSchema } from "@/lib/validators";

export async function createAcademicYearAction(input: {
  name: string;
  setActive?: boolean;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = createAcademicYearSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid academic year",
    };
  }

  const { name, setActive } = parsed.data;

  try {
    if (setActive) {
      await db.update(academicYears).set({ isActive: false });
    }

    await db.insert(academicYears).values({ name, isActive: setActive });
  } catch {
    return { ok: false, error: "An academic year with that name already exists." };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/academic-years");

  return { ok: true };
}

export async function setActiveAcademicYearAction(
  academicYearId: string,
): Promise<ActionResult> {
  await requireRole("admin");
  if (!isValidUuid(academicYearId)) {
    return { ok: false, error: "Invalid academic year ID." };
  }

  await db.update(academicYears).set({ isActive: false });
  await db
    .update(academicYears)
    .set({ isActive: true })
    .where(eq(academicYears.id, academicYearId));

  revalidatePath("/admin");
  revalidatePath("/admin/academic-years");

  return { ok: true };
}

export async function createSubjectAction(input: {
  code: string;
  name: string;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = createSubjectSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid subject input",
    };
  }

  try {
    await db.insert(subjects).values({
      code: parsed.data.code,
      name: parsed.data.name,
    });
  } catch {
    return { ok: false, error: "A subject with that code already exists." };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/subjects");

  return { ok: true };
}
