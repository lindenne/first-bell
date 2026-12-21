import { NextResponse } from "next/server";
import { getUserNotifications } from "@/features/notifications/queries";
import { runThrottledReminders } from "@/features/notifications/service";
import { getCurrentUser } from "@/lib/auth";
import { isWebPushConfigured } from "@/lib/web-push";

export async function GET() {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await runThrottledReminders();

  const { items, unreadCount } = await getUserNotifications(currentUser.id);
  const pushSupported = isWebPushConfigured();

  return NextResponse.json({
    items,
    unreadCount,
    pushSupported,
    vapidPublicKey: pushSupported
      ? (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null)
      : null,
  });
}
