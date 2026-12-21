"use client";

import { Bell } from "lucide-react";
import { useCallback, useEffect, useState, useTransition } from "react";
import {
  Button,
  Caption,
  Dialog,
  DialogContent,
  DialogTrigger,
  Notice,
  RowLink,
  RowList,
  TextButton,
} from "@/components/foundations";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/features/notifications/actions";
import type {
  NotificationFeedPayload,
  NotificationItem,
} from "@/features/notifications/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { PushNotificationToggle } from "./PushNotificationToggle";

const POLL_INTERVAL_MS = 30_000;

export function NotificationBell() {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.notifications;

  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [vapidPublicKey, setVapidPublicKey] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const fetchNotifications = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications", {
        cache: "no-store",
      });
      if (!response.ok) {
        return;
      }

      const payload = (await response.json()) as NotificationFeedPayload;
      setItems(payload.items);
      setUnreadCount(payload.unreadCount);
      setVapidPublicKey(payload.vapidPublicKey);
    } catch {
      return;
    }
  }, []);

  useEffect(() => {
    const initialTimer = window.setTimeout(() => {
      void fetchNotifications();
    }, 0);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchNotifications();
      }
    }, POLL_INTERVAL_MS);

    function handleWindowFocus() {
      void fetchNotifications();
    }

    window.addEventListener("focus", handleWindowFocus);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, [fetchNotifications]);

  function handleItemClick(notificationItem: NotificationItem) {
    setIsOpen(false);

    if (notificationItem.isRead) {
      return;
    }

    setItems((currentItems) =>
      currentItems.map((entry) =>
        entry.id === notificationItem.id ? { ...entry, isRead: true } : entry,
      ),
    );
    setUnreadCount((currentCount) => Math.max(0, currentCount - 1));

    startTransition(async () => {
      await markNotificationReadAction(notificationItem.id);
    });
  }

  function handleMarkAllRead() {
    setItems((currentItems) =>
      currentItems.map((entry) => ({ ...entry, isRead: true })),
    );
    setUnreadCount(0);

    startTransition(async () => {
      await markAllNotificationsReadAction();
    });
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        setIsOpen(nextOpen);
        if (nextOpen) {
          void fetchNotifications();
        }
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-label={copy.buttonLabel}
          className="relative px-2"
        >
          <Bell className="h-4 w-4" />

          {unreadCount > 0 ? (
            <Caption tone="primary" emphasis>
              {unreadCount > 99 ? "99+" : unreadCount}
            </Caption>
          ) : null}
        </Button>
      </DialogTrigger>

      <DialogContent title={copy.title} closeLabel={dictionary.common.close}>
        <div className="space-y-5">
          <PushNotificationToggle vapidPublicKey={vapidPublicKey} />

          {unreadCount > 0 ? (
            <TextButton disabled={isPending} onClick={handleMarkAllRead}>
              {copy.markAllRead}
            </TextButton>
          ) : null}

          {items.length === 0 ? (
            <Notice>{copy.empty}</Notice>
          ) : (
            <RowList>
              {items.map((item) => (
                <li key={item.id}>
                  <RowLink href={item.href} onClick={() => handleItemClick(item)}>
                    <span className="min-w-0 flex-1 space-y-1">
                      <Caption
                        tone="primary"
                        emphasis={!item.isRead}
                        className="block"
                      >
                        {item.title}
                      </Caption>

                      <Caption className="block">{item.body}</Caption>

                      <Caption className="block">
                        {formatShortDateTime(item.createdAt, locale)}
                      </Caption>
                    </span>

                    {!item.isRead ? (
                      <Caption tone="primary" emphasis className="shrink-0">
                        {copy.unreadBadge}
                      </Caption>
                    ) : null}
                  </RowLink>
                </li>
              ))}
            </RowList>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
