"use client";

import { useEffect, useState } from "react";
import { Caption, TextButton } from "@/components/foundations";
import { useLocale } from "@/lib/i18n/context";
import {
  disableBrowserPush,
  enableBrowserPush,
  getCurrentPushStatus,
  type PushSubscriptionStatus,
} from "@/lib/push-client";

interface PushNotificationToggleProps {
  vapidPublicKey?: string | null;
}

export function PushNotificationToggle({
  vapidPublicKey,
}: PushNotificationToggleProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.notifications;
  const resolvedVapidKey =
    vapidPublicKey ?? process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null;

  const [status, setStatus] = useState<PushSubscriptionStatus>("unsubscribed");
  const [isWorking, setIsWorking] = useState(false);
  const [testSent, setTestSent] = useState(false);

  useEffect(() => {
    let active = true;

    getCurrentPushStatus().then((detectedStatus) => {
      if (active) {
        setStatus(detectedStatus);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  if (!resolvedVapidKey || status === "unsupported") {
    return <Caption>{copy.pushUnsupportedStatus}</Caption>;
  }

  if (status === "blocked") {
    return <Caption>{copy.pushBlockedStatus}</Caption>;
  }

  async function handleToggle() {
    if (!resolvedVapidKey) {
      return;
    }

    setIsWorking(true);

    try {
      if (status === "subscribed") {
        const nextStatus = await disableBrowserPush();
        setStatus(nextStatus);
      } else {
        const result = await enableBrowserPush(resolvedVapidKey);
        setStatus(result.status);
      }
    } finally {
      setIsWorking(false);
    }
  }

  async function handleSendTestPush() {
    setIsWorking(true);
    setTestSent(false);

    try {
      const response = await fetch("/api/notifications/push/test", {
        method: "POST",
      });
      if (response.ok) {
        setTestSent(true);
        window.setTimeout(() => setTestSent(false), 2500);
      }
    } finally {
      setIsWorking(false);
    }
  }

  const isSubscribed = status === "subscribed";

  return (
    <div className="flex items-center justify-between gap-4">
      <Caption>{copy.pushLabel}</Caption>

      <div className="flex shrink-0 items-center gap-5">
        {isSubscribed ? (
          <TextButton disabled={isWorking} onClick={handleSendTestPush}>
            {testSent ? copy.pushTestSent : copy.pushTest}
          </TextButton>
        ) : null}

        <TextButton disabled={isWorking} onClick={handleToggle}>
          {isSubscribed ? copy.pushDisable : copy.pushEnable}
        </TextButton>
      </div>
    </div>
  );
}
