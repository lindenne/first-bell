"use client";

import { BellOff, BellRing, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, Muted } from "@/components/foundations";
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
    return <Muted size="sm">{copy.pushUnsupportedStatus}</Muted>;
  }

  if (status === "blocked") {
    return <Muted size="sm">{copy.pushBlockedStatus}</Muted>;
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

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Muted size="sm">
        {status === "subscribed" ? copy.pushEnabledStatus : copy.pushLabel}
      </Muted>

      <div className="flex items-center gap-1.5">
        {status === "subscribed" ? (
          <Button
            size="sm"
            variant="ghost"
            disabled={isWorking}
            onClick={handleSendTestPush}
          >
            <Send className="h-3.5 w-3.5" />
            <span>{testSent ? copy.pushTestSent : copy.pushTest}</span>
          </Button>
        ) : null}

        <Button
          size="sm"
          variant={status === "subscribed" ? "secondary" : "accent"}
          disabled={isWorking}
          onClick={handleToggle}
        >
          {status === "subscribed" ? (
            <BellOff className="h-3.5 w-3.5" />
          ) : (
            <BellRing className="h-3.5 w-3.5" />
          )}

          <span>
            {status === "subscribed" ? copy.pushDisable : copy.pushEnable}
          </span>
        </Button>
      </div>
    </div>
  );
}
