"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { classSubjects, subjects } from "@/db/schema";
import type { ActionResult } from "@/features/types";
import { isValidUuid } from "@/lib/access";
import { requireRole } from "@/lib/auth";
import { saveSubjectSchema } from "@/lib/validators";

/** Adds a subject, or changes one when its id is given. */
export async function saveSubjectAction(input: {
  subjectId?: string;
  code: string;
  name: string;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = saveSubjectSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid subject input",
    };
  }

  const { subjectId, code, name } = parsed.data;
  const sameCode = await db.query.subjects.findFirst({
    where: and(
      eq(subjects.code, code),
      subjectId ? ne(subjects.id, subjectId) : undefined,
    ),
  });

  if (sameCode) {
    return { ok: false, error: "A subject with that code already exists." };
  }

  if (subjectId) {
    await db
      .update(subjects)
      .set({ code, name })
      .where(eq(subjects.id, subjectId));
  } else {
    await db.insert(subjects).values({ code, name });
  }

  revalidatePath("/", "layout");

  return { ok: true };
}

/** Deleting a subject would delete its lessons, so only an unused one may go. */
export async function deleteSubjectAction(
  subjectId: string,
): Promise<ActionResult> {
  await requireRole("admin");

  if (!isValidUuid(subjectId)) {
    return { ok: false, error: "Invalid subject ID." };
  }

  const lesson = await db.query.classSubjects.findFirst({
    where: eq(classSubjects.subjectId, subjectId),
  });

  if (lesson) {
    return {
      ok: false,
      error: "This subject is taught in a class, so it cannot be deleted.",
    };
  }

  await db.delete(subjects).where(eq(subjects.id, subjectId));

  revalidatePath("/", "layout");

  return { ok: true };
}
