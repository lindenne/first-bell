import { and, eq, gt, isNotNull, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  assignments,
  bullyingReports,
  classStudents,
  notifications,
  submissions,
  users,
} from "@/db/schema";
import { dispatchWebPushToUsers } from "@/lib/web-push";
import type { CreateNotificationInput } from "./types";

const REMINDER_THROTTLE_MS = 5 * 60 * 1000;
let lastReminderCheckMs = 0;

export async function createAndSendNotifications(
  entries: CreateNotificationInput[],
): Promise<number> {
  if (entries.length === 0) {
    return 0;
  }

  const insertedRows = await db
    .insert(notifications)
    .values(
      entries.map((entry) => ({
        userId: entry.userId,
        type: entry.type,
        title: entry.title,
        body: entry.body,
        href: entry.href,
        dedupeKey: entry.dedupeKey ?? null,
      })),
    )
    .onConflictDoNothing({ target: notifications.dedupeKey })
    .returning({
      userId: notifications.userId,
      title: notifications.title,
      body: notifications.body,
      href: notifications.href,
    });

  if (insertedRows.length === 0) {
    return 0;
  }

  const pushMap = new Map<
    string,
    { title: string; body: string; href: string }
  >();
  for (const row of insertedRows) {
    pushMap.set(row.userId, {
      title: row.title,
      body: row.body,
      href: row.href,
    });
  }

  await dispatchWebPushToUsers(pushMap);

  return insertedRows.length;
}

export async function runPeriodicReminders(): Promise<{
  dueSoonCount: number;
  reportReminderCount: number;
}> {
  const dueSoonAssignments = await db.query.assignments.findMany({
    where: and(
      isNotNull(assignments.dueAt),
      gt(assignments.dueAt, sql`NOW()`),
      lte(assignments.dueAt, sql`NOW() + INTERVAL '24 hours'`),
    ),
    with: {
      classSubject: {
        with: {
          subject: true,
          schoolClass: true,
        },
      },
    },
  });

  const dueSoonEntries: CreateNotificationInput[] = [];

  for (const assignmentRecord of dueSoonAssignments) {
    const [enrolledStudents, existingSubmissions] = await Promise.all([
      db.query.classStudents.findMany({
        where: eq(classStudents.classId, assignmentRecord.classSubject.classId),
        with: { student: true },
      }),
      db.query.submissions.findMany({
        where: eq(submissions.assignmentId, assignmentRecord.id),
        columns: { studentId: true },
      }),
    ]);

    const submittedStudentIds = new Set(
      existingSubmissions.map((item) => item.studentId),
    );

    for (const enrollment of enrolledStudents) {
      if (
        !enrollment.student.isActive ||
        submittedStudentIds.has(enrollment.studentId)
      ) {
        continue;
      }

      dueSoonEntries.push({
        userId: enrollment.studentId,
        type: "assignment_due_soon",
        title: `Due soon: ${assignmentRecord.title}`,
        body: `${assignmentRecord.classSubject.subject.name} assignment is due within 24 hours.`,
        href: `/student/assignments/${assignmentRecord.id}`,
        dedupeKey: `due_soon:${assignmentRecord.id}:${enrollment.studentId}`,
      });
    }
  }

  const pendingReports = await db.query.bullyingReports.findMany({
    where: and(
      eq(bullyingReports.status, "new"),
      lte(bullyingReports.createdAt, sql`NOW() - INTERVAL '6 hours'`),
    ),
  });

  const reportReminderEntries: CreateNotificationInput[] = [];

  if (pendingReports.length > 0) {
    const activeCounselors = await db.query.users.findMany({
      where: and(
        eq(users.role, "teacher"),
        eq(users.isCounselor, true),
        eq(users.isActive, true),
      ),
      columns: { id: true },
    });

    for (const reportRecord of pendingReports) {
      const recipientIds = new Set<string>();
      if (reportRecord.assignedTeacherId) {
        recipientIds.add(reportRecord.assignedTeacherId);
      }

      if (reportRecord.routedToCounselor) {
        for (const counselor of activeCounselors) {
          recipientIds.add(counselor.id);
        }
      }

      for (const recipientId of recipientIds) {
        reportReminderEntries.push({
          userId: recipientId,
          type: "report_reminder",
          title: "Unreviewed bullying report",
          body: `Report at ${reportRecord.location} is still waiting for review.`,
          href: `/teacher/reports/${reportRecord.id}`,
          dedupeKey: `report_reminder:${reportRecord.id}:${recipientId}`,
        });
      }
    }
  }

  const [dueSoonCount, reportReminderCount] = await Promise.all([
    createAndSendNotifications(dueSoonEntries),
    createAndSendNotifications(reportReminderEntries),
  ]);

  return { dueSoonCount, reportReminderCount };
}

export async function runThrottledReminders(): Promise<void> {
  const nowMs = Date.now();
  if (nowMs - lastReminderCheckMs < REMINDER_THROTTLE_MS) {
    return;
  }

  lastReminderCheckMs = nowMs;

  try {
    await runPeriodicReminders();
  } catch {
    // Keep normal notification polling resilient if a background reminder fails.
  }
}
