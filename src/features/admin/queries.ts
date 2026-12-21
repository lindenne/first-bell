import { asc, desc } from "drizzle-orm";
import { db } from "@/db";
import { academicYears, subjects } from "@/db/schema";
import { getUsedClassSubjectIds } from "./lesson-usage";
import type { AdminAcademicYearRow, AdminSubjectRow } from "./types";

export async function getAdminSubjects(): Promise<AdminSubjectRow[]> {
  const subjectList = await db.query.subjects.findMany({
    orderBy: [asc(subjects.name)],
    with: {
      classSubjects: {
        columns: { id: true },
        with: {
          schoolClass: {
            columns: { id: true },
            with: { academicYear: { columns: { isActive: true } } },
          },
        },
      },
    },
  });

  return subjectList.map((subject) => ({
    id: subject.id,
    code: subject.code,
    name: subject.name,
    classCount: subject.classSubjects.filter(
      (pair) => pair.schoolClass.academicYear.isActive,
    ).length,
    canDelete: subject.classSubjects.length === 0,
  }));
}

export async function getAdminAcademicYears(): Promise<AdminAcademicYearRow[]> {
  const yearList = await db.query.academicYears.findMany({
    orderBy: [desc(academicYears.isActive), desc(academicYears.createdAt)],
    with: {
      classes: {
        columns: { id: true },
        with: {
          classSubjects: { columns: { id: true } },
          students: { columns: { id: true } },
        },
      },
    },
  });
  const usedIds = await getUsedClassSubjectIds(
    yearList.flatMap((year) =>
      year.classes.flatMap((schoolClass) =>
        schoolClass.classSubjects.map((pair) => pair.id),
      ),
    ),
  );

  return yearList.map((year) => ({
    id: year.id,
    name: year.name,
    isActive: year.isActive,
    classCount: year.classes.length,
    studentCount: year.classes.reduce(
      (total, schoolClass) => total + schoolClass.students.length,
      0,
    ),
    canDelete:
      !year.isActive &&
      !year.classes.some((schoolClass) =>
        schoolClass.classSubjects.some((pair) => usedIds.has(pair.id)),
      ),
  }));
}
