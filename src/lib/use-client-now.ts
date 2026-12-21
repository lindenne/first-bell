"use client";

import { useEffect, useState } from "react";

// Read the time only after mount so the server and the browser draw the same page.
export function useClientNowMs(): number | null {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      setNowMs(Date.now());
    }, 0);

    return () => {
      window.clearTimeout(timerId);
    };
  }, []);

  return nowMs;
}

export function isDateOverdue(
  dueAt: Date | string | null,
  nowMs: number | null,
): boolean {
  if (!dueAt || nowMs === null) {
    return false;
  }

  const dueTimestamp =
    typeof dueAt === "string" ? new Date(dueAt).getTime() : dueAt.getTime();

  return !Number.isNaN(dueTimestamp) && dueTimestamp < nowMs;
}
