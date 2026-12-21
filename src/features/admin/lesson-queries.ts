import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  academicYears,
  classes,
  classSubjects,
  subjects,
  users,
} from "@/db/schema";
import type { AdminLesson } from "./types";

/** Who teaches what in which class, for the school year that is running. */
export async function getActiveLessons(): Promise<AdminLesson[]> {
  return db
    .select({
      classId: classes.id,
      className: classes.name,
      subjectId: subjects.id,
      subjectName: subjects.name,
      teacherId: users.id,
      teacherName: users.fullName,
    })
    .from(classSubjects)
    .innerJoin(classes, eq(classes.id, classSubjects.classId))
    .innerJoin(academicYears, eq(academicYears.id, classes.academicYearId))
    .innerJoin(subjects, eq(subjects.id, classSubjects.subjectId))
    .innerJoin(users, eq(users.id, classSubjects.teacherId))
    .where(eq(academicYears.isActive, true))
    .orderBy(classes.name, subjects.name);
}
