import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  academicYears,
  classes,
  classStudents,
  classSubjects,
  scheduleSlots,
  subjects,
  users,
} from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { getGuideSteps } from "./setup-checks";
import type { GuideStep } from "./types";

/** Which setup steps are done for the school year in use. */
export async function getSetupSteps(): Promise<GuideStep[]> {
  await requireRole("admin");

  const activeClasses = db
    .select({ id: classes.id })
    .from(classes)
    .innerJoin(academicYears, eq(academicYears.id, classes.academicYearId))
    .where(eq(academicYears.isActive, true))
    .as("active_classes");

  const [
    activeYear,
    subjectCount,
    classCount,
    teacherCount,
    enrolledStudents,
    lessons,
    timetableSlots,
  ] = await Promise.all([
    db.query.academicYears.findFirst({
      where: eq(academicYears.isActive, true),
      columns: { id: true },
    }),
    db.$count(subjects),
    db.$count(activeClasses),
    db.$count(users, and(eq(users.role, "teacher"), eq(users.isActive, true))),
    db
      .select({ id: classStudents.id })
      .from(classStudents)
      .innerJoin(activeClasses, eq(activeClasses.id, classStudents.classId))
      .limit(1),
    db
      .select({ id: classSubjects.id })
      .from(classSubjects)
      .innerJoin(activeClasses, eq(activeClasses.id, classSubjects.classId))
      .limit(1),
    db
      .select({ id: scheduleSlots.id })
      .from(scheduleSlots)
      .innerJoin(
        classSubjects,
        eq(classSubjects.id, scheduleSlots.classSubjectId),
      )
      .innerJoin(activeClasses, eq(activeClasses.id, classSubjects.classId))
      .limit(1),
  ]);

  return getGuideSteps({
    hasActiveYear: activeYear !== undefined,
    subjects: subjectCount,
    classes: classCount,
    teachers: teacherCount,
    students: enrolledStudents.length,
    lessons: lessons.length,
    timetableSlots: timetableSlots.length,
  });
}
