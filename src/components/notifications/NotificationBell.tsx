"use client";

import { Bell, CheckCheck } from "lucide-react";
import { useCallback, useEffect, useState, useTransition } from "react";
import {
  Badge,
  Body,
  Button,
  CardLink,
  CardTitle,
  Dialog,
  DialogContent,
  DialogTrigger,
  Divider,
  EmptyState,
  InsetPanel,
  Mono,
  Muted,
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
            <Badge tone="orange" mono>
              {unreadCount > 99 ? "99+" : unreadCount}
            </Badge>
          ) : null}
        </Button>
      </DialogTrigger>

      <DialogContent
        title={copy.title}
        closeLabel={dictionary.common.close}
      >
        <div className="space-y-4">
          <InsetPanel>
            <PushNotificationToggle vapidPublicKey={vapidPublicKey} />
          </InsetPanel>

          {unreadCount > 0 ? (
            <div className="flex justify-end">
              <Button
                size="sm"
                variant="ghost"
                disabled={isPending}
                onClick={handleMarkAllRead}
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>{copy.markAllRead}</span>
              </Button>
            </div>
          ) : null}

          <Divider />

          {items.length === 0 ? (
            <EmptyState
              title={copy.emptyTitle}
              description={copy.emptyDescription}
            />
          ) : (
            <div className="max-h-[55vh] space-y-2 overflow-y-auto pr-1">
              {items.map((item) => (
                <CardLink
                  key={item.id}
                  href={item.href}
                  compact
                  onClick={() => handleItemClick(item)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle size="sm">{item.title}</CardTitle>

                    {!item.isRead ? (
                      <Badge tone="orange">{copy.unreadBadge}</Badge>
                    ) : null}
                  </div>

                  <Body size="sm" className="mt-1">
                    {item.body}
                  </Body>

                  <Muted size="sm" className="mt-1.5">
                    <Mono>{formatShortDateTime(item.createdAt, locale)}</Mono>
                  </Muted>
                </CardLink>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
