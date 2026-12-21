import { eq, inArray } from "drizzle-orm";
import * as webpush from "web-push";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";

interface PushPayload {
  title: string;
  body: string;
  href: string;
}

let vapidConfigured = false;

function ensureVapidConfigured(): boolean {
  if (vapidConfigured) {
    return true;
  }

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT ?? "mailto:admin@first-bell.local";

  if (!publicKey || !privateKey) {
    return false;
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);
  vapidConfigured = true;

  return true;
}

export function isWebPushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY,
  );
}

export async function dispatchWebPushToUsers(
  notificationsByUser: Map<string, PushPayload>,
): Promise<void> {
  if (notificationsByUser.size === 0 || !ensureVapidConfigured()) {
    return;
  }

  const userIds = Array.from(notificationsByUser.keys());
  const subscriptions = await db.query.pushSubscriptions.findMany({
    where: inArray(pushSubscriptions.userId, userIds),
  });

  if (subscriptions.length === 0) {
    return;
  }

  await Promise.allSettled(
    subscriptions.map(async (subscriptionRecord) => {
      const payload = notificationsByUser.get(subscriptionRecord.userId);
      if (!payload) {
        return;
      }

      try {
        await webpush.sendNotification(
          {
            endpoint: subscriptionRecord.endpoint,
            keys: {
              p256dh: subscriptionRecord.p256dh,
              auth: subscriptionRecord.auth,
            },
          },
          JSON.stringify(payload),
        );
      } catch (pushError: unknown) {
        const statusCode =
          typeof pushError === "object" &&
          pushError !== null &&
          "statusCode" in pushError
            ? Number((pushError as { statusCode?: number }).statusCode)
            : 0;

        // Remove expired or revoked push endpoints so future sends stay clean.
        if (statusCode === 404 || statusCode === 410) {
          await db
            .delete(pushSubscriptions)
            .where(eq(pushSubscriptions.id, subscriptionRecord.id));
        }
      }
    }),
  );
}
