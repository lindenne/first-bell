import "dotenv/config";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db, postgresPool } from "@/db";
import {
  academicYears,
  assignments,
  classes,
  classStudents,
  classSubjects,
  scheduleSlots,
  subjects,
  users,
} from "@/db/schema";
import { copyYear, type YearCopyScope } from "@/features/admin/copy-year";
import type { Transaction } from "@/features/admin/enrollment";

class UndoEverything extends Error {}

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

/** A year with one class, one lesson, a task and an active and an old student. */
async function copySmallYear(transaction: Transaction, scope: YearCopyScope) {
  const [oldYear, newYear] = await transaction
    .insert(academicYears)
    .values([
      { name: `Old ${crypto.randomUUID()}` },
      { name: `New ${crypto.randomUUID()}` },
    ])
    .returning();
  const [teacher, student, leaver] = await transaction
    .insert(users)
    .values(
      (["teacher", "student", "student"] as const).map((role, order) => ({
        username: crypto.randomUUID(),
        fullName: `Person ${order}`,
        passwordHash: "x",
        role,
        isActive: order !== 2,
      })),
    )
    .returning();
  const [oldClass] = await transaction
    .insert(classes)
    .values({
      academicYearId: oldYear.id,
      name: "7Z",
      gradeLevel: 7,
      homeroomTeacherId: teacher.id,
    })
    .returning();
  const subject = await transaction.query.subjects.findFirst({
    orderBy: subjects.name,
  });
  const [lesson] = await transaction
    .insert(classSubjects)
    .values({
      classId: oldClass.id,
      subjectId: subject!.id,
      teacherId: teacher.id,
    })
    .returning();
  await transaction.insert(classStudents).values([
    { classId: oldClass.id, studentId: student.id },
    { classId: oldClass.id, studentId: leaver.id },
  ]);
  await transaction.insert(scheduleSlots).values({
    classSubjectId: lesson.id,
    dayOfWeek: 1,
    startTime: "07:30",
    endTime: "09:00",
    room: "Lab",
  });
  await transaction.insert(assignments).values({
    classSubjectId: lesson.id,
    authorId: teacher.id,
    title: "Old task",
    description: "x",
  });

  await copyYear(transaction, oldYear.id, newYear.id, scope);

  const newClasses = await transaction.query.classes.findMany({
    where: eq(classes.academicYearId, newYear.id),
    with: {
      students: true,
      classSubjects: { with: { assignments: true, scheduleSlots: true } },
    },
  });

  return { newClasses, teacher, student };
}

describe("copying a school year", () => {
  afterAll(async () => {
    await postgresPool.end();
  });

  it("copies the whole setup but no work and no one who left", async () => {
    await runAndUndo(async (transaction) => {
      const { newClasses, teacher, student } = await copySmallYear(
        transaction,
        "everything",
      );
      const [newClass] = newClasses;
      const [newLesson] = newClass.classSubjects;

      expect(newClasses).toHaveLength(1);
      expect(newClass.homeroomTeacherId).toBe(teacher.id);
      expect(newClass.students.map((row) => row.studentId)).toEqual([
        student.id,
      ]);
      expect(newLesson.teacherId).toBe(teacher.id);
      expect(newLesson.scheduleSlots).toMatchObject([
        { dayOfWeek: 1, startTime: "07:30", room: "Lab" },
      ]);
      expect(newLesson.assignments).toEqual([]);
    });
  });

  it("can leave out the students and the timetable", async () => {
    await runAndUndo(async (transaction) => {
      const { newClasses } = await copySmallYear(transaction, "teachers");

      expect(newClasses[0].students).toEqual([]);
      expect(newClasses[0].classSubjects).toHaveLength(1);
      expect(newClasses[0].classSubjects[0].scheduleSlots).toEqual([]);
    });
  });
});
