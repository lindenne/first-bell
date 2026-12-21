"use client";

import { Copy, Headline } from "@/components/foundations";
import { formatCountdown } from "@/features/exams/countdown";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface ExamLockedProps {
  remainingMs: number;
}

export function ExamLocked({ remainingMs }: ExamLockedProps) {
  const copy = useLocale().dictionary.exams.student;

  return (
    <div
      data-focus-mode
      className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 px-5 py-12"
    >
      <div role="alert" className="space-y-4">
        <Headline as="h1">{copy.lockedTitle}</Headline>

        <Copy tone="primary">{copy.lockedWhy}</Copy>

        <Copy tone="primary">{copy.lockedWhatNow}</Copy>
      </div>

      <Copy className="border-t border-border-default pt-4 tabular-nums">
        {fillCopy(copy.lockedTime, { time: formatCountdown(remainingMs) })}
      </Copy>
    </div>
  );
}
