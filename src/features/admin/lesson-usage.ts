import { inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  assignments,
  attendanceSessions,
  exams,
  posts,
} from "@/db/schema";

/**
 * Finds which class subjects already hold work. Removing one of those would also
 * remove its tasks, grades, exams and attendance.
 */
export async function getUsedClassSubjectIds(
  classSubjectIds: string[],
): Promise<Set<string>> {
  if (classSubjectIds.length === 0) {
    return new Set();
  }

  const usedRows = await Promise.all(
    [posts, assignments, exams, attendanceSessions].map((table) =>
      db
        .selectDistinct({ classSubjectId: table.classSubjectId })
        .from(table)
        .where(inArray(table.classSubjectId, classSubjectIds)),
    ),
  );

  return new Set(usedRows.flat().map((row) => row.classSubjectId));
}
