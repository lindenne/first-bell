export type PushSubscriptionStatus =
  | "unsupported"
  | "blocked"
  | "unsubscribed"
  | "subscribed";

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const normalizedBase64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const rawBinary = window.atob(normalizedBase64);
  const buffer = new ArrayBuffer(rawBinary.length);
  const outputArray = new Uint8Array(buffer);

  for (let byteIndex = 0; byteIndex < rawBinary.length; byteIndex += 1) {
    outputArray[byteIndex] = rawBinary.charCodeAt(byteIndex);
  }

  return outputArray;
}

export function isBrowserPushSupported(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  return (
    "Notification" in window &&
    "serviceWorker" in navigator &&
    "PushManager" in window
  );
}

export async function getCurrentPushStatus(): Promise<PushSubscriptionStatus> {
  if (!isBrowserPushSupported()) {
    return "unsupported";
  }

  if (Notification.permission === "denied") {
    return "blocked";
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration("/sw.js");
    if (!registration) {
      return "unsubscribed";
    }

    const existingSub = await registration.pushManager.getSubscription();
    if (!existingSub) {
      return "unsubscribed";
    }

    // Confirm this browser endpoint actually belongs to the currently signed in account.
    const response = await fetch(
      `/api/notifications/push?endpoint=${encodeURIComponent(existingSub.endpoint)}`,
      { cache: "no-store" },
    );

    if (!response.ok) {
      return "unsubscribed";
    }

    const payload = (await response.json()) as { subscribed?: boolean };

    return payload.subscribed ? "subscribed" : "unsubscribed";
  } catch {
    return "unsubscribed";
  }
}

export async function enableBrowserPush(
  vapidPublicKey: string,
): Promise<{ ok: boolean; status: PushSubscriptionStatus; error?: string }> {
  if (!isBrowserPushSupported()) {
    return { ok: false, status: "unsupported" };
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return {
      ok: false,
      status: permission === "denied" ? "blocked" : "unsubscribed",
    };
  }

  const registration = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;

  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
    });
  }

  const jsonPayload = subscription.toJSON();
  const response = await fetch("/api/notifications/push", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      endpoint: jsonPayload.endpoint,
      keys: jsonPayload.keys,
    }),
  });

  if (!response.ok) {
    return {
      ok: false,
      status: "unsubscribed",
      error: "Failed to save push subscription.",
    };
  }

  return { ok: true, status: "subscribed" };
}

export async function disableBrowserPush(): Promise<PushSubscriptionStatus> {
  if (!isBrowserPushSupported()) {
    return "unsupported";
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration("/sw.js");
    const existingSub = await registration?.pushManager.getSubscription();

    if (existingSub) {
      await fetch("/api/notifications/push", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: existingSub.endpoint }),
      });

      await existingSub.unsubscribe();
    }
  } catch {
    return "unsubscribed";
  }

  return "unsubscribed";
}
