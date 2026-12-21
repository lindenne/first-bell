import { eq } from "drizzle-orm";
import { db } from "@/db";
import { academicYears, classes } from "@/db/schema";

/**
 * Subquery of this year's classes. People stay linked to their classes of
 * earlier years, so a page about "my class" has to ask for the current one.
 */
export function activeClassIds() {
  return db
    .select({ id: classes.id })
    .from(classes)
    .innerJoin(academicYears, eq(academicYears.id, classes.academicYearId))
    .where(eq(academicYears.isActive, true));
}
