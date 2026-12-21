"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { classSubjects, scheduleSlots } from "@/db/schema";
import type { ActionResult } from "@/features/types";
import { isValidUuid } from "@/lib/access";
import { requireRole } from "@/lib/auth";
import { doTimeRangesOverlap } from "@/lib/schedule";
import { createScheduleSlotSchema } from "@/lib/validators";

export async function findScheduleConflict(input: {
  classSubjectId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}): Promise<string | null> {
  const targetPair = await db.query.classSubjects.findFirst({
    where: eq(classSubjects.id, input.classSubjectId),
    with: {
      schoolClass: true,
      subject: true,
      teacher: true,
    },
  });

  if (!targetPair) {
    return "Selected subject mapping was not found.";
  }

  const sameDaySlots = await db.query.scheduleSlots.findMany({
    where: eq(scheduleSlots.dayOfWeek, input.dayOfWeek),
    with: {
      classSubject: {
        with: {
          schoolClass: true,
          subject: true,
          teacher: true,
        },
      },
    },
  });

  for (const existingSlot of sameDaySlots) {
    if (
      existingSlot.classSubject.schoolClass.academicYearId !==
      targetPair.schoolClass.academicYearId
    ) {
      continue;
    }

    const overlaps = doTimeRangesOverlap(
      input.startTime,
      input.endTime,
      existingSlot.startTime,
      existingSlot.endTime,
    );

    if (!overlaps) {
      continue;
    }

    if (existingSlot.classSubject.classId === targetPair.classId) {
      return `Class ${targetPair.schoolClass.name} already has ${existingSlot.classSubject.subject.name} (${existingSlot.startTime} - ${existingSlot.endTime}).`;
    }

    if (existingSlot.classSubject.teacherId === targetPair.teacherId) {
      return `${targetPair.teacher.fullName} already teaches ${existingSlot.classSubject.schoolClass.name} (${existingSlot.startTime} - ${existingSlot.endTime}).`;
    }
  }

  return null;
}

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

  revalidatePath("/admin/schedule");
  revalidatePath("/student");
  revalidatePath("/teacher");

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

  revalidatePath("/admin/schedule");
  revalidatePath("/student");
  revalidatePath("/teacher");

  return { ok: true };
}
