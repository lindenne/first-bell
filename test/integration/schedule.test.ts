import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db, postgresPool } from "@/db";
import {
  classes,
  classSubjects,
  scheduleSlots,
  subjects,
  users,
} from "@/db/schema";
import { findScheduleConflict } from "@/features/schedule/find-conflict";
import {
  getStudentWeeklySchedule,
  getTeacherWeeklySchedule,
} from "@/features/schedule/queries";

describe("PostgreSQL 17 weekly timetable and overlap conflict checks", () => {
  afterAll(async () => {
    await postgresPool.end();
  });

  it("detects both same-class and cross-class teacher overlaps", async () => {
    const [class7A, class7B, mathSubject, scienceSubject, hendraUser, bimaUser] =
      await Promise.all([
        db.query.classes.findFirst({ where: eq(classes.name, "7A") }),
        db.query.classes.findFirst({ where: eq(classes.name, "7B") }),
        db.query.subjects.findFirst({ where: eq(subjects.code, "MATH") }),
        db.query.subjects.findFirst({ where: eq(subjects.code, "IPA") }),
        db.query.users.findFirst({ where: eq(users.username, "guru.hendra") }),
        db.query.users.findFirst({ where: eq(users.username, "260714") }),
      ]);

    expect(class7A).toBeDefined();
    expect(class7B).toBeDefined();
    expect(mathSubject).toBeDefined();
    expect(scienceSubject).toBeDefined();
    expect(hendraUser).toBeDefined();
    expect(bimaUser).toBeDefined();

    const [science7A, math7B] = await Promise.all([
      db.query.classSubjects.findFirst({
        where: and(
          eq(classSubjects.classId, class7A!.id),
          eq(classSubjects.subjectId, scienceSubject!.id),
        ),
      }),
      db.query.classSubjects.findFirst({
        where: and(
          eq(classSubjects.classId, class7B!.id),
          eq(classSubjects.subjectId, mathSubject!.id),
        ),
      }),
    ]);

    expect(science7A).toBeDefined();
    expect(math7B).toBeDefined();

    // Monday 08:00 overlaps 7A Mathematics (07:30 to 09:00) in the same class.
    const classConflict = await findScheduleConflict({
      classSubjectId: science7A!.id,
      dayOfWeek: 1,
      startTime: "08:00",
      endTime: "09:00",
    });
    expect(classConflict).toContain("Class 7A");

    // Monday 08:00 overlaps Mr. Hendra teaching 7A Mathematics even though this is class 7B.
    const teacherConflict = await findScheduleConflict({
      classSubjectId: math7B!.id,
      dayOfWeek: 1,
      startTime: "08:00",
      endTime: "09:00",
    });
    expect(teacherConflict).toContain("Mr. Hendra Wijaya");

    // Tuesday 13:00 has zero class or teacher overlap.
    const noConflict = await findScheduleConflict({
      classSubjectId: math7B!.id,
      dayOfWeek: 2,
      startTime: "13:00",
      endTime: "14:00",
    });
    expect(noConflict).toBeNull();

    // A lesson that keeps its own hours does not clash with itself.
    const ownSlot = await db.query.scheduleSlots.findFirst({
      where: eq(scheduleSlots.classSubjectId, math7B!.id),
    });
    expect(ownSlot).toBeDefined();
    expect(
      await findScheduleConflict({ ...ownSlot!, slotId: ownSlot!.id }),
    ).toBeNull();

    const [studentSlots, teacherSlots] = await Promise.all([
      getStudentWeeklySchedule(bimaUser!.id),
      getTeacherWeeklySchedule(hendraUser!.id),
    ]);

    expect(studentSlots.length).toBeGreaterThan(0);
    expect(studentSlots.some((slotItem) => slotItem.dayOfWeek === 6)).toBe(true);
    expect(teacherSlots.length).toBeGreaterThan(0);
    expect(teacherSlots.some((slotItem) => slotItem.className === "7C")).toBe(
      true,
    );
  });
});
