import { asc, desc } from "drizzle-orm";
import { db } from "@/db";
import { academicYears, subjects } from "@/db/schema";
import type { AdminAcademicYearRow, AdminSubjectRow } from "./types";

export async function getAdminSubjects(): Promise<AdminSubjectRow[]> {
  const subjectList = await db.query.subjects.findMany({
    orderBy: [asc(subjects.name)],
    with: {
      classSubjects: true,
    },
  });

  return subjectList.map((subjectRecord) => ({
    id: subjectRecord.id,
    code: subjectRecord.code,
    name: subjectRecord.name,
    assignedClassesCount: subjectRecord.classSubjects.length,
  }));
}

export async function getAdminAcademicYears(): Promise<AdminAcademicYearRow[]> {
  const yearList = await db.query.academicYears.findMany({
    orderBy: [desc(academicYears.createdAt)],
    with: {
      classes: true,
    },
  });

  return yearList.map((yearRecord) => ({
    id: yearRecord.id,
    name: yearRecord.name,
    isActive: yearRecord.isActive,
    classCount: yearRecord.classes.length,
  }));
}
