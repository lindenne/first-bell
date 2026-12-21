import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import type { NotificationItem } from "./types";

export async function getUserNotifications(
  userId: string,
  limit = 25,
): Promise<{ items: NotificationItem[]; unreadCount: number }> {
  const [recentRows, unreadRows] = await Promise.all([
    db.query.notifications.findMany({
      where: eq(notifications.userId, userId),
      orderBy: [desc(notifications.createdAt)],
      limit,
    }),
    db.query.notifications.findMany({
      where: and(
        eq(notifications.userId, userId),
        eq(notifications.isRead, false),
      ),
      columns: { id: true },
    }),
  ]);

  return {
    items: recentRows.map((row) => ({
      id: row.id,
      type: row.type,
      title: row.title,
      body: row.body,
      href: row.href,
      isRead: row.isRead,
      createdAt: row.createdAt.toISOString(),
    })),
    unreadCount: unreadRows.length,
  };
}
