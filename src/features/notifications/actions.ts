"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { isValidUuid } from "@/lib/access";
import { requireUser } from "@/lib/auth";

export async function markNotificationReadAction(
  notificationId: string,
): Promise<{ ok: boolean }> {
  const currentUser = await requireUser();
  if (!isValidUuid(notificationId)) {
    return { ok: false };
  }

  await db
    .update(notifications)
    .set({ isRead: true })
    .where(
      and(
        eq(notifications.id, notificationId),
        eq(notifications.userId, currentUser.id),
      ),
    );

  return { ok: true };
}

export async function markAllNotificationsReadAction(): Promise<{
  ok: boolean;
}> {
  const currentUser = await requireUser();

  await db
    .update(notifications)
    .set({ isRead: true })
    .where(
      and(
        eq(notifications.userId, currentUser.id),
        eq(notifications.isRead, false),
      ),
    );

  return { ok: true };
}
