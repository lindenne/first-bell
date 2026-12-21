import { NextResponse } from "next/server";
import { getCurrentUser, getRoleHomePath } from "@/lib/auth";
import { dispatchWebPushToUsers, isWebPushConfigured } from "@/lib/web-push";

export async function POST() {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isWebPushConfigured()) {
    return NextResponse.json(
      { error: "Web Push is not configured on the server." },
      { status: 503 },
    );
  }

  const pushMap = new Map<
    string,
    { title: string; body: string; href: string }
  >();
  pushMap.set(currentUser.id, {
    title: "First Bell — Test Notification",
    body: `Push notifications are working for ${currentUser.fullName}.`,
    href: getRoleHomePath(currentUser.role),
  });

  await dispatchWebPushToUsers(pushMap);

  return NextResponse.json({ ok: true });
}
