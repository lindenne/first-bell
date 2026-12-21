"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { academicYears, classes, classSubjects } from "@/db/schema";
import type { ActionResult } from "@/features/types";
import { isValidUuid } from "@/lib/access";
import { requireRole } from "@/lib/auth";
import {
  createAcademicYearSchema,
  renameAcademicYearSchema,
} from "@/lib/validators";
import { copyYear, type YearCopyScope } from "./copy-year";
import { getUsedClassSubjectIds } from "./lesson-usage";

const NAME_TAKEN = {
  ok: false,
  error: "An academic year with that name already exists.",
};

async function isNameTaken(name: string, ownId?: string): Promise<boolean> {
  const sameName = await db.query.academicYears.findFirst({
    where: and(
      eq(academicYears.name, name),
      ownId ? ne(academicYears.id, ownId) : undefined,
    ),
  });

  return sameName !== undefined;
}

export async function createAcademicYearAction(input: {
  name: string;
  copy: YearCopyScope | "nothing";
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = createAcademicYearSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid academic year",
    };
  }

  const { name, copy } = parsed.data;

  if (await isNameTaken(name)) {
    return NAME_TAKEN;
  }

  await db.transaction(async (transaction) => {
    const currentYear = await transaction.query.academicYears.findFirst({
      where: eq(academicYears.isActive, true),
    });
    const [newYear] = await transaction
      .insert(academicYears)
      // The very first year has nothing to wait for.
      .values({ name, isActive: currentYear === undefined })
      .returning();

    if (currentYear && copy !== "nothing") {
      await copyYear(transaction, currentYear.id, newYear.id, copy);
    }
  });

  revalidatePath("/", "layout");

  return { ok: true };
}

export async function renameAcademicYearAction(input: {
  academicYearId: string;
  name: string;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = renameAcademicYearSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid academic year",
    };
  }

  const { academicYearId, name } = parsed.data;

  if (await isNameTaken(name, academicYearId)) {
    return NAME_TAKEN;
  }

  await db
    .update(academicYears)
    .set({ name })
    .where(eq(academicYears.id, academicYearId));

  revalidatePath("/", "layout");

  return { ok: true };
}

export async function setActiveAcademicYearAction(
  academicYearId: string,
): Promise<ActionResult> {
  await requireRole("admin");

  if (!isValidUuid(academicYearId)) {
    return { ok: false, error: "Invalid academic year ID." };
  }

  const isSwitched = await db.transaction(async (transaction) => {
    const [nextYear] = await transaction
      .update(academicYears)
      .set({ isActive: true })
      .where(eq(academicYears.id, academicYearId))
      .returning();

    if (!nextYear) {
      return false;
    }

    await transaction
      .update(academicYears)
      .set({ isActive: false })
      .where(ne(academicYears.id, academicYearId));

    return true;
  });

  if (!isSwitched) {
    return { ok: false, error: "Academic year not found." };
  }

  revalidatePath("/", "layout");

  return { ok: true };
}

/** Deleting a year deletes its classes, so only one without any work may go. */
export async function deleteAcademicYearAction(
  academicYearId: string,
): Promise<ActionResult> {
  await requireRole("admin");

  if (!isValidUuid(academicYearId)) {
    return { ok: false, error: "Invalid academic year ID." };
  }

  const [year, lessons] = await Promise.all([
    db.query.academicYears.findFirst({
      where: eq(academicYears.id, academicYearId),
    }),
    db
      .select({ id: classSubjects.id })
      .from(classSubjects)
      .innerJoin(classes, eq(classes.id, classSubjects.classId))
      .where(eq(classes.academicYearId, academicYearId)),
  ]);

  if (!year) {
    return { ok: false, error: "Academic year not found." };
  }

  const usedIds = await getUsedClassSubjectIds(
    lessons.map((lesson) => lesson.id),
  );

  if (year.isActive || usedIds.size > 0) {
    return {
      ok: false,
      error: "This year is in use, so it cannot be deleted.",
    };
  }

  await db
    .delete(academicYears)
    .where(
      and(
        eq(academicYears.id, academicYearId),
        eq(academicYears.isActive, false),
      ),
    );

  revalidatePath("/", "layout");

  return { ok: true };
}
