import "dotenv/config";
import { eq, inArray } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db, postgresPool } from "@/db";
import { notifications, users } from "@/db/schema";
import { getUserNotifications } from "@/features/notifications/queries";
import { createAndSendNotifications } from "@/features/notifications/service";

describe("Notifications persistence, deduplication, and user isolation", () => {
  afterAll(async () => {
    await postgresPool.end();
  });

  it("creates notifications, deduplicates by dedupeKey, and isolates feeds per user", async () => {
    const [studentRecord, counselorRecord] = await Promise.all([
      db.query.users.findFirst({ where: eq(users.username, "260714") }),
      db.query.users.findFirst({ where: eq(users.username, "guru.bk") }),
    ]);

    expect(studentRecord).toBeDefined();
    expect(counselorRecord).toBeDefined();

    const uniqueTag = `test-${Date.now()}`;
    const dedupeKey = `due_soon:${uniqueTag}:${studentRecord!.id}`;
    const createdIds: string[] = [];

    try {
      const firstInsertCount = await createAndSendNotifications([
        {
          userId: studentRecord!.id,
          type: "assignment_due_soon",
          title: `Due soon ${uniqueTag}`,
          body: "Math assignment due within 24 hours.",
          href: "/student/tasks",
          dedupeKey,
        },
        {
          userId: counselorRecord!.id,
          type: "report_received",
          title: `Anonymous report ${uniqueTag}`,
          body: "Location: Hallway",
          href: "/teacher/reports",
        },
      ]);

      expect(firstInsertCount).toBe(2);

      // Sending the same dedupeKey again must insert zero duplicates.
      const duplicateInsertCount = await createAndSendNotifications([
        {
          userId: studentRecord!.id,
          type: "assignment_due_soon",
          title: `Due soon ${uniqueTag}`,
          body: "Duplicate reminder should be skipped.",
          href: "/student/tasks",
          dedupeKey,
        },
      ]);

      expect(duplicateInsertCount).toBe(0);

      const studentFeed = await getUserNotifications(studentRecord!.id, 50);
      const counselorFeed = await getUserNotifications(counselorRecord!.id, 50);

      const studentMatches = studentFeed.items.filter((item) =>
        item.title.includes(uniqueTag),
      );
      const counselorMatches = counselorFeed.items.filter((item) =>
        item.title.includes(uniqueTag),
      );

      expect(studentMatches).toHaveLength(1);
      expect(studentMatches[0].type).toBe("assignment_due_soon");
      expect(counselorMatches).toHaveLength(1);
      expect(counselorMatches[0].type).toBe("report_received");

      createdIds.push(studentMatches[0].id, counselorMatches[0].id);
    } finally {
      if (createdIds.length > 0) {
        await db
          .delete(notifications)
          .where(inArray(notifications.id, createdIds));
      }
    }
  });
});
