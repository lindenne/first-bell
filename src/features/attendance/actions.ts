"use server";

import { and, eq, like, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  attendanceRecords,
  attendanceSessions,
  classStudents,
  classSubjects,
} from "@/db/schema";
import { createAndSendNotifications } from "@/features/notifications/service";
import type { CreateNotificationInput } from "@/features/notifications/types";
import type { ActionResult } from "@/features/types";
import { requireRole } from "@/lib/auth";
import { saveAttendanceSessionSchema } from "@/lib/validators";
import type { AttendanceStatus } from "./types";

const MONTHLY_ALPA_ALERT_THRESHOLD = 3;

export async function saveAttendanceSessionAction(input: {
  classSubjectId: string;
  sessionDate: string;
  topicNote?: string;
  entries: Array<{
    studentId: string;
    status: AttendanceStatus;
    note?: string;
  }>;
}): Promise<ActionResult> {
  const teacher = await requireRole("teacher");
  const parsed = saveAttendanceSessionSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid attendance input.",
    };
  }

  const classSubject = await db.query.classSubjects.findFirst({
    where: and(
      eq(classSubjects.id, parsed.data.classSubjectId),
      eq(classSubjects.teacherId, teacher.id),
    ),
    with: {
      schoolClass: true,
      subject: true,
    },
  });

  if (!classSubject) {
    return { ok: false, error: "Not authorized for this class." };
  }

  const enrollments = await db.query.classStudents.findMany({
    where: eq(classStudents.classId, classSubject.classId),
    with: { student: true },
  });

  const enrolledById = new Map(
    enrollments
      .filter((enrollment) => enrollment.student.isActive)
      .map((enrollment) => [enrollment.studentId, enrollment.student]),
  );

  // One entry per student, because a single insert cannot write the same row twice.
  const entryByStudent = new Map(
    parsed.data.entries.map((entry) => [entry.studentId, entry]),
  );
  const validEntries = Array.from(entryByStudent.values()).filter((entry) =>
    enrolledById.has(entry.studentId),
  );

  if (validEntries.length === 0) {
    return { ok: false, error: "No enrolled students found in submission." };
  }

  const sessionId = await db.transaction(async (transaction) => {
    const [savedSession] = await transaction
      .insert(attendanceSessions)
      .values({
        classSubjectId: classSubject.id,
        sessionDate: parsed.data.sessionDate,
        topicNote: parsed.data.topicNote,
        recordedBy: teacher.id,
      })
      .onConflictDoUpdate({
        target: [
          attendanceSessions.classSubjectId,
          attendanceSessions.sessionDate,
        ],
        set: {
          topicNote: parsed.data.topicNote,
          recordedBy: teacher.id,
          updatedAt: new Date(),
        },
      })
      .returning({ id: attendanceSessions.id });

    // Upsert so editing a date updates statuses cleanly without duplicate rows.
    await transaction
      .insert(attendanceRecords)
      .values(
        validEntries.map((entry) => ({
          sessionId: savedSession.id,
          studentId: entry.studentId,
          status: entry.status,
          note: entry.status === "present" ? null : entry.note,
        })),
      )
      .onConflictDoUpdate({
        target: [attendanceRecords.sessionId, attendanceRecords.studentId],
        set: {
          status: sql`excluded.status`,
          note: sql`excluded.note`,
        },
      });

    return savedSession.id;
  });

  const absentEntries = validEntries.filter(
    (entry) => entry.status === "absent",
  );

  if (absentEntries.length > 0) {
    const notificationsToSend: CreateNotificationInput[] = [];
    const monthPrefix = parsed.data.sessionDate.slice(0, 7);

    for (const absentEntry of absentEntries) {
      notificationsToSend.push({
        userId: absentEntry.studentId,
        type: "attendance_absent",
        title: `Marked absent in ${classSubject.subject.name}`,
        body:
          `Recorded as absent (Alpa) on ${parsed.data.sessionDate}. ` +
          "Contact your teacher if this was an error.",
        href: "/student",
        dedupeKey: `attendance_absent:${sessionId}:${absentEntry.studentId}`,
      });

      if (classSubject.schoolClass.homeroomTeacherId) {
        const monthlyAbsenceRows = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(attendanceRecords)
          .innerJoin(
            attendanceSessions,
            eq(attendanceRecords.sessionId, attendanceSessions.id),
          )
          .where(
            and(
              eq(attendanceRecords.studentId, absentEntry.studentId),
              eq(attendanceRecords.status, "absent"),
              like(attendanceSessions.sessionDate, `${monthPrefix}%`),
            ),
          );

        const monthlyAbsentCount = monthlyAbsenceRows[0]?.count ?? 0;
        const studentRecord = enrolledById.get(absentEntry.studentId);

        if (
          monthlyAbsentCount >= MONTHLY_ALPA_ALERT_THRESHOLD &&
          studentRecord
        ) {
          notificationsToSend.push({
            userId: classSubject.schoolClass.homeroomTeacherId,
            type: "attendance_alert",
            title: `Attendance alert: ${studentRecord.fullName}`,
            body:
              `${studentRecord.fullName} (${classSubject.schoolClass.name}) has ` +
              `${monthlyAbsentCount} unexcused absences (Alpa) in ${monthPrefix}.`,
            href: "/teacher",
            dedupeKey: `attendance_alert:${absentEntry.studentId}:${monthPrefix}`,
          });
        }
      }
    }

    await createAndSendNotifications(notificationsToSend);
  }

  revalidatePath(`/teacher/classes/${classSubject.id}`);
  revalidatePath("/student");
  revalidatePath("/admin/attendance");

  return { ok: true };
}
