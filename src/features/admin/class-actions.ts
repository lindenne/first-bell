"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  academicYears,
  classes,
  classStudents,
  classSubjects,
  users,
} from "@/db/schema";
import type { ActionResult } from "@/features/types";
import { isValidUuid } from "@/lib/access";
import { requireRole } from "@/lib/auth";
import {
  addStudentsToClassSchema,
  classEnrollmentSchema,
  createClassesSchema,
  saveClassTeachersSchema,
  updateClassSchema,
} from "@/lib/validators";
import { moveStudentsToClass } from "./enrollment";
import { getUsedClassSubjectIds } from "./lesson-usage";

export async function createClassesAction(input: {
  names: string[];
  gradeLevel: number;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = createClassesSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid class input",
    };
  }

  const activeYear = await db.query.academicYears.findFirst({
    where: eq(academicYears.isActive, true),
    with: { classes: { columns: { name: true } } },
  });

  if (!activeYear) {
    return { ok: false, error: "Create and activate an academic year first." };
  }

  const names = Array.from(new Set(parsed.data.names));
  const takenName = names.find((name) =>
    activeYear.classes.some(
      (schoolClass) => schoolClass.name.toLowerCase() === name.toLowerCase(),
    ),
  );

  if (takenName) {
    return { ok: false, error: `Class ${takenName} already exists.` };
  }

  await db.insert(classes).values(
    names.map((name) => ({
      academicYearId: activeYear.id,
      name,
      gradeLevel: parsed.data.gradeLevel,
    })),
  );

  revalidatePath("/admin", "layout");

  return { ok: true };
}

export async function updateClassAction(input: {
  classId: string;
  name: string;
  gradeLevel: number;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = updateClassSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Invalid class input" };
  }

  const { classId, name, gradeLevel } = parsed.data;

  try {
    await db
      .update(classes)
      .set({ name, gradeLevel })
      .where(eq(classes.id, classId));
  } catch {
    return {
      ok: false,
      error: "A class with that name already exists in the active term.",
    };
  }

  revalidatePath("/", "layout");

  return { ok: true };
}

/** Only an empty class can go. Anything else would take grades with it. */
export async function deleteClassAction(classId: string): Promise<ActionResult> {
  await requireRole("admin");

  if (!isValidUuid(classId)) {
    return { ok: false, error: "Class not found." };
  }

  const classRecord = await db.query.classes.findFirst({
    where: eq(classes.id, classId),
    with: {
      students: { columns: { id: true }, limit: 1 },
      classSubjects: { columns: { id: true }, limit: 1 },
    },
  });

  if (!classRecord) {
    return { ok: false, error: "Class not found." };
  }

  if (classRecord.students.length > 0 || classRecord.classSubjects.length > 0) {
    return {
      ok: false,
      error: "Take out its students and subjects before deleting this class.",
    };
  }

  await db.delete(classes).where(eq(classes.id, classId));
  revalidatePath("/admin", "layout");

  return { ok: true };
}

export async function saveClassTeachersAction(input: {
  classId: string;
  homeroomTeacherId: string | null;
  lessons: Array<{ subjectId: string; teacherId: string | null }>;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = saveClassTeachersSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Select both a subject and a teacher." };
  }

  const { classId, homeroomTeacherId, lessons } = parsed.data;
  const classRecord = await db.query.classes.findFirst({
    where: eq(classes.id, classId),
    with: { classSubjects: { with: { subject: true } } },
  });

  if (!classRecord) {
    return { ok: false, error: "Class not found." };
  }

  const currentBySubject = new Map(
    classRecord.classSubjects.map((pair) => [pair.subjectId, pair]),
  );
  const changedLessons = lessons.filter(
    (lesson) =>
      lesson.teacherId !==
      (currentBySubject.get(lesson.subjectId)?.teacherId ?? null),
  );

  // Someone who stopped teaching may stay where they are, but not be added.
  const newTeacherIds = new Set(
    changedLessons.flatMap((lesson) => lesson.teacherId ?? []),
  );

  if (homeroomTeacherId && homeroomTeacherId !== classRecord.homeroomTeacherId) {
    newTeacherIds.add(homeroomTeacherId);
  }

  if (newTeacherIds.size > 0) {
    const activeTeachers = await db.query.users.findMany({
      where: and(
        inArray(users.id, Array.from(newTeacherIds)),
        eq(users.role, "teacher"),
        eq(users.isActive, true),
      ),
      columns: { id: true },
    });

    if (activeTeachers.length !== newTeacherIds.size) {
      return { ok: false, error: "Selected user is not an active teacher." };
    }
  }

  const removedPairs = changedLessons
    .filter((lesson) => lesson.teacherId === null)
    .flatMap((lesson) => currentBySubject.get(lesson.subjectId) ?? []);
  const usedIds = await getUsedClassSubjectIds(
    removedPairs.map((pair) => pair.id),
  );
  const usedPair = removedPairs.find((pair) => usedIds.has(pair.id));

  if (usedPair) {
    return {
      ok: false,
      error: `${usedPair.subject.name} already has work in this class, so it has to stay.`,
    };
  }

  await db.transaction(async (transaction) => {
    await transaction
      .update(classes)
      .set({ homeroomTeacherId })
      .where(eq(classes.id, classId));

    if (removedPairs.length > 0) {
      await transaction.delete(classSubjects).where(
        inArray(
          classSubjects.id,
          removedPairs.map((pair) => pair.id),
        ),
      );
    }

    for (const { subjectId, teacherId } of changedLessons) {
      if (teacherId) {
        await transaction
          .insert(classSubjects)
          .values({ classId, subjectId, teacherId })
          .onConflictDoUpdate({
            target: [classSubjects.classId, classSubjects.subjectId],
            set: { teacherId },
          });
      }
    }
  });

  revalidatePath("/", "layout");

  return { ok: true };
}

export async function addStudentsToClassAction(input: {
  classId: string;
  studentIds: string[];
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = addStudentsToClassSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Invalid student or class selection.",
    };
  }

  const { classId } = parsed.data;
  const studentIds = Array.from(new Set(parsed.data.studentIds));
  const [classRecord, foundStudents] = await Promise.all([
    db.query.classes.findFirst({ where: eq(classes.id, classId) }),
    db.query.users.findMany({
      where: and(inArray(users.id, studentIds), eq(users.role, "student")),
      columns: { id: true },
    }),
  ]);

  if (!classRecord) {
    return { ok: false, error: "Class not found." };
  }

  if (foundStudents.length !== studentIds.length) {
    return { ok: false, error: "Selected user is not a student." };
  }

  await db.transaction((transaction) =>
    moveStudentsToClass(transaction, classId, studentIds),
  );

  revalidatePath("/", "layout");

  return { ok: true };
}

export async function removeStudentFromClassAction(input: {
  classId: string;
  studentId: string;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = classEnrollmentSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Invalid enrollment parameters." };
  }

  await db
    .delete(classStudents)
    .where(
      and(
        eq(classStudents.classId, parsed.data.classId),
        eq(classStudents.studentId, parsed.data.studentId),
      ),
    );

  revalidatePath("/", "layout");

  return { ok: true };
}
