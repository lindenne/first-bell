import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { classSubjects, scheduleSlots } from "@/db/schema";
import { doTimeRangesOverlap } from "@/lib/schedule";

export async function findScheduleConflict(input: {
  /** The lesson being changed, which cannot clash with itself. */
  slotId?: string;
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
    where: and(
      eq(scheduleSlots.dayOfWeek, input.dayOfWeek),
      input.slotId ? ne(scheduleSlots.id, input.slotId) : undefined,
    ),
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
