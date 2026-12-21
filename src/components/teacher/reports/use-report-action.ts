"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ActionResult } from "@/features/types";
import { useLocale } from "@/lib/i18n/context";

/** Runs one change to a report, then shows the new state or the reason it failed. */
export function useReportAction() {
  const router = useRouter();
  const { actionFailed } = useLocale().dictionary.reports.staff;
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function runAction(
    action: () => Promise<ActionResult>,
    onSuccess?: () => void,
  ) {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await action();

      if (!result.ok) {
        setErrorMessage(result.error ?? actionFailed);

        return;
      }

      onSuccess?.();
      router.refresh();
    });
  }

  return { errorMessage, isPending, runAction };
}
