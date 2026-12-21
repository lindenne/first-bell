"use client";

import { useEffect, useState } from "react";

const REFRESH_INTERVAL_MS = 20_000;

/** Current time that keeps moving. Null until mount so prerendering stays stable. */
export function useClientClock(): Date | null {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    function updateClock() {
      setNow(new Date());
    }

    const initialTimer = window.setTimeout(updateClock, 0);
    const intervalId = window.setInterval(updateClock, REFRESH_INTERVAL_MS);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
    };
  }, []);

  return now;
}
