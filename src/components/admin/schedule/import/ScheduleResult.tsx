"use client";

import {
  ButtonLink,
  Copy,
  EditorialTitle,
  TextButton,
} from "@/components/foundations";
import type { ScheduleImportResult } from "@/features/schedule/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface ScheduleResultProps {
  result: ScheduleImportResult;
  onStartOver: () => void;
}

export function ScheduleResult({ result, onStartOver }: ScheduleResultProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.importPeople;
  const scheduleCopy = dictionary.schedule.importList;
  const createdCount = result.createdCount ?? 0;
  const changedCount = result.changedCount ?? 0;
  const skippedCount = result.skippedCount ?? 0;

  return (
    <section className="space-y-8">
      <div className="space-y-2">
        <EditorialTitle>
          {createdCount > 0
            ? fillCopy(scheduleCopy.saved, { count: createdCount })
            : fillCopy(copy.savedChanges, { count: changedCount })}
        </EditorialTitle>

        {createdCount > 0 && changedCount > 0 ? (
          <Copy>{fillCopy(copy.savedChanges, { count: changedCount })}</Copy>
        ) : null}

        {skippedCount > 0 ? (
          <Copy>{fillCopy(copy.skipped, { count: skippedCount })}</Copy>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <ButtonLink href="/admin/schedule">{scheduleCopy.open}</ButtonLink>

        <TextButton onClick={onStartOver}>{copy.another}</TextButton>
      </div>
    </section>
  );
}
