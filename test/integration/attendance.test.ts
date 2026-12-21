import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db, postgresPool } from "@/db";
import {
  attendanceRecords,
  attendanceSessions,
  classes,
  classSubjects,
  subjects,
  users,
} from "@/db/schema";
import {
  getAdminAttendancePage,
  getAdminClassAttendance,
} from "@/features/attendance/admin-queries";
import {
  getStudentPersonalAttendance,
  getTeacherClassAttendance,
} from "@/features/attendance/queries";

describe("PostgreSQL 17 quick attendance isolation and recap", () => {
  afterAll(async () => {
    await postgresPool.end();
  });

  it("isolates teacher class ownership and computes student and admin recaps", async () => {
    const [class7A, mathSubject, hendraUser, sariUser, bimaUser] =
      await Promise.all([
        db.query.classes.findFirst({ where: eq(classes.name, "7A") }),
        db.query.subjects.findFirst({ where: eq(subjects.code, "MATH") }),
        db.query.users.findFirst({ where: eq(users.username, "guru.hendra") }),
        db.query.users.findFirst({ where: eq(users.username, "guru.sari") }),
        db.query.users.findFirst({ where: eq(users.username, "260714") }),
      ]);

    expect(class7A).toBeDefined();
    expect(mathSubject).toBeDefined();
    expect(hendraUser).toBeDefined();
    expect(sariUser).toBeDefined();
    expect(bimaUser).toBeDefined();

    const math7A = await db.query.classSubjects.findFirst({
      where: and(
        eq(classSubjects.classId, class7A!.id),
        eq(classSubjects.subjectId, mathSubject!.id),
      ),
    });
    expect(math7A).toBeDefined();

    const [hendraView, sariUnauthorized, bimaSummary, adminOverview] =
      await Promise.all([
        getTeacherClassAttendance(hendraUser!.id, math7A!.id),
        getTeacherClassAttendance(sariUser!.id, math7A!.id),
        getStudentPersonalAttendance(bimaUser!.id),
        getAdminAttendancePage(),
      ]);

    expect(hendraView).not.toBeNull();
    expect(hendraView!.sessions.length).toBeGreaterThan(0);
    expect(hendraView!.recapRows.length).toBeGreaterThan(0);

    // Non assigned teacher cannot read or manage another teacher's attendance.
    expect(sariUnauthorized).toBeNull();

    expect(bimaSummary.totalSessions).toBeGreaterThan(0);
    expect(bimaSummary.recentHistory.length).toBeGreaterThan(0);

    expect(adminOverview.classes.length).toBeGreaterThan(0);

    const classAttendance = await getAdminClassAttendance(class7A!.id);
    const classRow = adminOverview.classes.find(
      (row) => row.classId === class7A!.id,
    );

    expect(classRow?.sessionCount).toBeGreaterThan(0);
    expect(classAttendance?.sessions).toHaveLength(classRow!.sessionCount);
    expect(classAttendance?.attendanceRate).toBe(classRow!.attendanceRate);
    expect(await getAdminClassAttendance("not-a-class")).toBeNull();
  });

  it("upserts session and student records idempotently on the same date", async () => {
    const [class7A, mathSubject, hendraUser, bimaUser] = await Promise.all([
      db.query.classes.findFirst({ where: eq(classes.name, "7A") }),
      db.query.subjects.findFirst({ where: eq(subjects.code, "MATH") }),
      db.query.users.findFirst({ where: eq(users.username, "guru.hendra") }),
      db.query.users.findFirst({ where: eq(users.username, "260714") }),
    ]);

    const math7A = await db.query.classSubjects.findFirst({
      where: and(
        eq(classSubjects.classId, class7A!.id),
        eq(classSubjects.subjectId, mathSubject!.id),
      ),
    });

    const testDate = "2026-01-15";
    let createdSessionId: string | null = null;

    try {
      const [firstSession] = await db
        .insert(attendanceSessions)
        .values({
          classSubjectId: math7A!.id,
          sessionDate: testDate,
          topicNote: "Initial draft",
          recordedBy: hendraUser!.id,
        })
        .returning({ id: attendanceSessions.id });
      createdSessionId = firstSession.id;

      await db.insert(attendanceRecords).values({
        sessionId: firstSession.id,
        studentId: bimaUser!.id,
        status: "present",
      });

      const [updatedSession] = await db
        .insert(attendanceSessions)
        .values({
          classSubjectId: math7A!.id,
          sessionDate: testDate,
          topicNote: "Updated topic",
          recordedBy: hendraUser!.id,
        })
        .onConflictDoUpdate({
          target: [
            attendanceSessions.classSubjectId,
            attendanceSessions.sessionDate,
          ],
          set: { topicNote: "Updated topic" },
        })
        .returning({ id: attendanceSessions.id });

      expect(updatedSession.id).toBe(firstSession.id);

      await db
        .insert(attendanceRecords)
        .values({
          sessionId: updatedSession.id,
          studentId: bimaUser!.id,
          status: "excused",
          note: "Updated status",
        })
        .onConflictDoUpdate({
          target: [attendanceRecords.sessionId, attendanceRecords.studentId],
          set: { status: "excused", note: "Updated status" },
        });

      const fetched = await getTeacherClassAttendance(
        hendraUser!.id,
        math7A!.id,
        "2026-01",
      );

      expect(fetched?.recordsByDate[testDate]?.topicNote).toBe("Updated topic");
      expect(
        fetched?.recordsByDate[testDate]?.statuses[bimaUser!.id]?.status,
      ).toBe("excused");
    } finally {
      if (createdSessionId) {
        await db
          .delete(attendanceSessions)
          .where(eq(attendanceSessions.id, createdSessionId));
      }
    }
  });
});
