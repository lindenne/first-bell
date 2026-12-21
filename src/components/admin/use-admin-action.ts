"use client";

import { useRouter } from "next/navigation";
import { startTransition as showTogether, useState, useTransition } from "react";
import type { ActionResult } from "@/features/types";
import { useLocale } from "@/lib/i18n/context";

/** Runs one change, then shows the new state or the reason it failed. */
export function useAdminAction() {
  const router = useRouter();
  const { actionFailed } = useLocale().dictionary.common;
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function runAction(
    action: () => Promise<ActionResult>,
    onSuccess?: () => void,
  ) {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await action();

      // Keeps the form and the refreshed page in one update, without a flicker.
      showTogether(() => {
        if (!result.ok) {
          setErrorMessage(result.error ?? actionFailed);

          return;
        }

        onSuccess?.();
        router.refresh();
      });
    });
  }

  return {
    errorMessage,
    isPending,
    runAction,
    clearError: () => setErrorMessage(null),
  };
}
