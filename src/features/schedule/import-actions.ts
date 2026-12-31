"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { scheduleSlots } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { importScheduleSchema } from "@/lib/validators";
import {
  MAX_SCHEDULE_ROWS,
  planScheduleImport,
  readScheduleLines,
} from "./import-plan";
import { getAdminScheduleData } from "./queries";
import type {
  ScheduleImportPlanRow,
  ScheduleImportPreview,
  ScheduleImportResult,
} from "./types";

async function planFromText(
  text: string,
): Promise<{ error: string } | { rows: ScheduleImportPlanRow[] }> {
  const parsed = importScheduleSchema.safeParse({ text });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid import." };
  }

  const lines = readScheduleLines(parsed.data.text);

  if (lines.length === 0) {
    return { error: "Paste the list or choose a CSV file." };
  }

  if (lines.length > MAX_SCHEDULE_ROWS) {
    return { error: `Import at most ${MAX_SCHEDULE_ROWS} rows at a time.` };
  }

  return { rows: planScheduleImport(lines, await getAdminScheduleData()) };
}

export async function previewScheduleImportAction(
  text: string,
): Promise<ScheduleImportPreview> {
  await requireRole("admin");
  const plan = await planFromText(text);

  if ("error" in plan) {
    return { ok: false, error: plan.error };
  }

  return {
    ok: true,
    rows: plan.rows.map((row) => ({
      lineNumber: row.lineNumber,
      className: row.className,
      dayOfWeek: row.dayOfWeek,
      startTime: row.startTime,
      endTime: row.endTime,
      subjectName: row.subjectName,
      teacherName: row.teacherName,
      room: row.room,
      status: row.status,
      problem: row.problem,
      problemValue: row.problemValue,
    })),
  };
}

/** Saves every row without a problem, all together or not at all. */
export async function runScheduleImportAction(
  text: string,
): Promise<ScheduleImportResult> {
  await requireRole("admin");
  const plan = await planFromText(text);

  if ("error" in plan) {
    return { ok: false, error: plan.error };
  }

  const newSlots = plan.rows.flatMap((row) =>
    row.status === "new" && row.classSubjectId && row.dayOfWeek
      ? [
          {
            classSubjectId: row.classSubjectId,
            dayOfWeek: row.dayOfWeek,
            startTime: row.startTime,
            endTime: row.endTime,
            room: row.room,
          },
        ]
      : [],
  );
  const changedRows = plan.rows.filter((row) => row.status === "changed");

  try {
    await db.transaction(async (transaction) => {
      if (newSlots.length > 0) {
        await transaction.insert(scheduleSlots).values(newSlots);
      }

      for (const { slotId, room } of changedRows) {
        if (slotId) {
          await transaction
            .update(scheduleSlots)
            .set({ room })
            .where(eq(scheduleSlots.id, slotId));
        }
      }
    });
  } catch (error) {
    console.error("Timetable import failed", error);

    return { ok: false, error: "Failed to save the import." };
  }

  revalidatePath("/", "layout");

  return {
    ok: true,
    createdCount: newSlots.length,
    changedCount: changedRows.length,
    skippedCount: plan.rows.filter((row) => row.status === "problem").length,
  };
}
