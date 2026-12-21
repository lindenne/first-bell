"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { scheduleSlots } from "@/db/schema";
import type { ActionResult } from "@/features/types";
import { isValidUuid } from "@/lib/access";
import { requireRole } from "@/lib/auth";
import { createScheduleSlotSchema } from "@/lib/validators";
import { findScheduleConflict } from "./find-conflict";

export async function createScheduleSlotAction(input: {
  classSubjectId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room?: string;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = createScheduleSlotSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid schedule slot input.",
    };
  }

  const { classSubjectId, dayOfWeek, startTime, endTime, room } = parsed.data;
  const conflictMessage = await findScheduleConflict({
    classSubjectId,
    dayOfWeek,
    startTime,
    endTime,
  });

  if (conflictMessage) {
    return { ok: false, error: conflictMessage };
  }

  await db.insert(scheduleSlots).values({
    classSubjectId,
    dayOfWeek,
    startTime,
    endTime,
    room,
  });

  revalidatePath("/", "layout");

  return { ok: true };
}

export async function updateScheduleSlotAction(input: {
  slotId: string;
  classSubjectId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room?: string;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = createScheduleSlotSchema.safeParse(input);

  if (!parsed.success || !isValidUuid(input.slotId)) {
    return {
      ok: false,
      error:
        parsed.error?.issues[0]?.message ?? "Invalid schedule slot input.",
    };
  }

  const conflictMessage = await findScheduleConflict({
    ...parsed.data,
    slotId: input.slotId,
  });

  if (conflictMessage) {
    return { ok: false, error: conflictMessage };
  }

  await db
    .update(scheduleSlots)
    .set(parsed.data)
    .where(eq(scheduleSlots.id, input.slotId));

  revalidatePath("/", "layout");

  return { ok: true };
}

export async function deleteScheduleSlotAction(
  slotId: string,
): Promise<ActionResult> {
  await requireRole("admin");

  if (!isValidUuid(slotId)) {
    return { ok: false, error: "Invalid schedule slot ID." };
  }

  await db.delete(scheduleSlots).where(eq(scheduleSlots.id, slotId));

  revalidatePath("/", "layout");

  return { ok: true };
}
