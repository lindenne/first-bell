"use client";

import { useEffect, useState } from "react";
import { EditorialTitle } from "@/components/foundations";

const START_SECONDS = 24 * 60 + 18;

/** Sample exam timer that ticks like the real one. */
export function LandingCountdown() {
  const [secondsLeft, setSecondsLeft] = useState(START_SECONDS);

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setSecondsLeft((seconds) => (seconds > 0 ? seconds - 1 : START_SECONDS));
    }, 1000);

    return () => {
      window.clearInterval(timerId);
    };
  }, []);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = String(secondsLeft % 60).padStart(2, "0");

  return (
    <EditorialTitle role="presentation">
      {`${minutes}:${seconds}`}
    </EditorialTitle>
  );
}
