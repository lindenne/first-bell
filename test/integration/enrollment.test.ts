import "dotenv/config";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db, postgresPool } from "@/db";
import { academicYears, classes, classStudents, users } from "@/db/schema";
import {
  leaveClasses,
  moveStudentsToClass,
  type Transaction,
} from "@/features/admin/enrollment";
import { getUsedClassSubjectIds } from "@/features/admin/lesson-usage";

class UndoEverything extends Error {}

/** Runs against real tables, then takes every change back. */
async function runAndUndo(
  check: (transaction: Transaction) => Promise<void>,
): Promise<void> {
  await db
    .transaction(async (transaction) => {
      await check(transaction);

      throw new UndoEverything();
    })
    .catch((error: unknown) => {
      if (!(error instanceof UndoEverything)) {
        throw error;
      }
    });
}

async function createSchool(transaction: Transaction) {
  const [oldYear, activeYear] = await transaction
    .insert(academicYears)
    .values([
      { name: `Old ${crypto.randomUUID()}` },
      { name: `Now ${crypto.randomUUID()}`, isActive: true },
    ])
    .returning();
  const [oldClass, firstClass, secondClass] = await transaction
    .insert(classes)
    .values([
      { academicYearId: oldYear.id, name: "6Z", gradeLevel: 7 },
      { academicYearId: activeYear.id, name: "7Y", gradeLevel: 7 },
      { academicYearId: activeYear.id, name: "7Z", gradeLevel: 7 },
    ])
    .returning();
  const [student] = await transaction
    .insert(users)
    .values({
      username: `test-${crypto.randomUUID()}`,
      fullName: "Test Student",
      role: "student",
      passwordHash: "unused",
    })
    .returning();

  await transaction
    .insert(classStudents)
    .values({ classId: oldClass.id, studentId: student.id });

  async function getClassIds(): Promise<string[]> {
    const enrollments = await transaction
      .select({ classId: classStudents.classId })
      .from(classStudents)
      .where(eq(classStudents.studentId, student.id));

    return enrollments.map((enrollment) => enrollment.classId).sort();
  }

  return { oldClass, firstClass, secondClass, student, getClassIds };
}

describe("one class per student in a school year", () => {
  afterAll(async () => {
    await postgresPool.end();
  });

  it("moves a student instead of adding a second class", async () => {
    await runAndUndo(async (transaction) => {
      const school = await createSchool(transaction);
      const { oldClass, firstClass, secondClass, student } = school;

      await moveStudentsToClass(transaction, firstClass.id, [student.id]);
      await moveStudentsToClass(transaction, secondClass.id, [student.id]);
      await moveStudentsToClass(transaction, secondClass.id, [student.id]);

      expect(await school.getClassIds()).toEqual(
        [oldClass.id, secondClass.id].sort(),
      );
    });
  });

  it("keeps earlier years when a student leaves the class of this year", async () => {
    await runAndUndo(async (transaction) => {
      const school = await createSchool(transaction);

      await moveStudentsToClass(transaction, school.firstClass.id, [
        school.student.id,
      ]);
      await leaveClasses(transaction, school.student.id);

      expect(await school.getClassIds()).toEqual([school.oldClass.id]);
    });
  });

  it("finds lessons that already hold work", async () => {
    const assignment = await db.query.assignments.findFirst();

    expect(assignment).toBeDefined();
    expect(
      await getUsedClassSubjectIds([
        assignment!.classSubjectId,
        crypto.randomUUID(),
      ]),
    ).toEqual(new Set([assignment!.classSubjectId]));
  });
});
