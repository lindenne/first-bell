"use client";

import { useCallback, useEffect, useState } from "react";
import type { TeacherExamDetail } from "@/features/exams/types";

const REFRESH_INTERVAL_MS = 8_000;

/** Keeps results current while students work, but only when the page is visible. */
export function useExamMonitor(initialDetail: TeacherExamDetail) {
  const [detail, setDetail] = useState(initialDetail);
  const examId = initialDetail.examId;

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/exams/${examId}/monitor`, {
        cache: "no-store",
      });

      if (response.ok) {
        setDetail((await response.json()) as TeacherExamDetail);
      }
    } catch {
      // A missed refresh is harmless because the next one follows in seconds.
    }
  }, [examId]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refresh();
      }
    }, REFRESH_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [refresh]);

  return { detail, refresh };
}
