import { and, eq, inArray } from "drizzle-orm";
import type { db } from "@/db";
import { academicYears, classes, classStudents } from "@/db/schema";

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Puts students in a class and takes them out of any other class of the same
 * school year, because a student belongs to one class at a time.
 */
export async function moveStudentsToClass(
  transaction: Transaction,
  classId: string,
  studentIds: string[],
): Promise<void> {
  const [targetClass] = await transaction
    .select({ academicYearId: classes.academicYearId })
    .from(classes)
    .where(eq(classes.id, classId));

  if (!targetClass) {
    throw new Error("Class not found.");
  }

  const yearClasses = await transaction
    .select({ id: classes.id })
    .from(classes)
    .where(eq(classes.academicYearId, targetClass.academicYearId));
  const otherClassIds = yearClasses
    .map((yearClass) => yearClass.id)
    .filter((yearClassId) => yearClassId !== classId);

  if (otherClassIds.length > 0) {
    await transaction
      .delete(classStudents)
      .where(
        and(
          inArray(classStudents.classId, otherClassIds),
          inArray(classStudents.studentId, studentIds),
        ),
      );
  }

  await transaction
    .insert(classStudents)
    .values(studentIds.map((studentId) => ({ classId, studentId })))
    .onConflictDoNothing();
}

/** Takes a student out of their class this year. Earlier years stay as they were. */
export async function leaveClasses(
  transaction: Transaction,
  studentId: string,
): Promise<void> {
  const activeClassIds = transaction
    .select({ id: classes.id })
    .from(classes)
    .innerJoin(academicYears, eq(academicYears.id, classes.academicYearId))
    .where(eq(academicYears.isActive, true));

  await transaction
    .delete(classStudents)
    .where(
      and(
        eq(classStudents.studentId, studentId),
        inArray(classStudents.classId, activeClassIds),
      ),
    );
}
