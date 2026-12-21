import { and, eq, inArray } from "drizzle-orm";
import {
  classes,
  classStudents,
  classSubjects,
  scheduleSlots,
  users,
} from "@/db/schema";
import type { Transaction } from "./enrollment";

/** Classes with their homeroom and subject teachers, or the whole year. */
export type YearCopyScope = "teachers" | "everything";

/**
 * Fills a new school year with the setup of another. Tasks, grades and
 * attendance stay behind, because those belong to the year they were made in.
 */
export async function copyYear(
  transaction: Transaction,
  fromYearId: string,
  toYearId: string,
  scope: YearCopyScope,
): Promise<void> {
  const oldClasses = await transaction.query.classes.findMany({
    where: eq(classes.academicYearId, fromYearId),
    with: { classSubjects: true },
  });

  if (oldClasses.length === 0) {
    return;
  }

  const newClassIds = new Map(
    oldClasses.map((oldClass) => [oldClass.id, crypto.randomUUID()]),
  );
  const oldLessons = oldClasses.flatMap((oldClass) => oldClass.classSubjects);
  const newLessonIds = new Map(
    oldLessons.map((oldLesson) => [oldLesson.id, crypto.randomUUID()]),
  );

  await transaction.insert(classes).values(
    oldClasses.map((oldClass) => ({
      id: newClassIds.get(oldClass.id)!,
      academicYearId: toYearId,
      name: oldClass.name,
      gradeLevel: oldClass.gradeLevel,
      homeroomTeacherId: oldClass.homeroomTeacherId,
    })),
  );

  if (oldLessons.length > 0) {
    await transaction.insert(classSubjects).values(
      oldLessons.map((oldLesson) => ({
        id: newLessonIds.get(oldLesson.id)!,
        classId: newClassIds.get(oldLesson.classId)!,
        subjectId: oldLesson.subjectId,
        teacherId: oldLesson.teacherId,
      })),
    );
  }

  if (scope === "teachers") {
    return;
  }

  const enrollments = await transaction
    .select({
      classId: classStudents.classId,
      studentId: classStudents.studentId,
    })
    .from(classStudents)
    .innerJoin(users, eq(users.id, classStudents.studentId))
    .where(
      and(
        inArray(classStudents.classId, Array.from(newClassIds.keys())),
        eq(users.isActive, true),
      ),
    );

  if (enrollments.length > 0) {
    await transaction.insert(classStudents).values(
      enrollments.map(({ classId, studentId }) => ({
        classId: newClassIds.get(classId)!,
        studentId,
      })),
    );
  }

  if (oldLessons.length === 0) {
    return;
  }

  const slots = await transaction.query.scheduleSlots.findMany({
    where: inArray(
      scheduleSlots.classSubjectId,
      Array.from(newLessonIds.keys()),
    ),
  });

  if (slots.length > 0) {
    await transaction.insert(scheduleSlots).values(
      slots.map((slot) => ({
        classSubjectId: newLessonIds.get(slot.classSubjectId)!,
        dayOfWeek: slot.dayOfWeek,
        startTime: slot.startTime,
        endTime: slot.endTime,
        room: slot.room,
      })),
    );
  }
}
