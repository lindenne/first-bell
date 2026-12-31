"use client";

import { useState } from "react";
import { PreviewLine } from "@/components/admin/import/PreviewLine";
import {
  Button,
  Copy,
  EditorialTitle,
  FormMessage,
  RowList,
  SectionTitle,
  TextButton,
} from "@/components/foundations";
import type { ScheduleImportRow } from "@/features/schedule/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

const PREVIEW_ROWS = 20;

interface SchedulePreviewProps {
  rows: ScheduleImportRow[];
  errorMessage: string | null;
  isPending: boolean;
  onBack: () => void;
  onSave: () => void;
}

export function SchedulePreview({
  rows,
  errorMessage,
  isPending,
  onBack,
  onSave,
}: SchedulePreviewProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.importPeople;
  const scheduleCopy = dictionary.schedule;
  const [showsEveryRow, setShowsEveryRow] = useState(false);

  const newCount = rows.filter((row) => row.status === "new").length;
  const changedCount = rows.filter((row) => row.status === "changed").length;
  const unchangedCount = rows.filter(
    (row) => row.status === "unchanged",
  ).length;
  const problemRows = rows.filter((row) => row.status === "problem");
  const goodRows = rows.filter(
    (row) => row.status === "new" || row.status === "changed",
  );
  const visibleRows = showsEveryRow ? goodRows : goodRows.slice(0, PREVIEW_ROWS);

  const summary = [
    newCount > 0
      ? fillCopy(scheduleCopy.importList.newLessons, { count: newCount })
      : "",
    changedCount > 0 ? fillCopy(copy.changedCount, { count: changedCount }) : "",
    problemRows.length > 0
      ? fillCopy(copy.problemCount, { count: problemRows.length })
      : "",
  ]
    .filter(Boolean)
    .join(", ");

  function renderRow(row: ScheduleImportRow) {
    const day = row.dayOfWeek ? scheduleCopy.days[row.dayOfWeek] : "";
    const outcome = row.problem
      ? fillCopy(scheduleCopy.importList.problems[row.problem], {
          value: row.problemValue,
        })
      : [row.teacherName, row.room].filter(Boolean).join(", ");

    return (
      <PreviewLine
        key={row.lineNumber}
        line={fillCopy(copy.line, { number: row.lineNumber })}
        title={[row.className, row.subjectName].filter(Boolean).join(" ") || "–"}
        subtitle={`${day} ${row.startTime}–${row.endTime}`.trim()}
        outcome={outcome}
        isProblem={row.problem !== null}
      />
    );
  }

  return (
    <div className="space-y-10">
      <div className="space-y-2">
        <EditorialTitle>{summary || copy.nothingNew}</EditorialTitle>

        {unchangedCount > 0 ? (
          <Copy>
            {fillCopy(copy.unchangedCount, { count: unchangedCount })}
          </Copy>
        ) : null}
      </div>

      {problemRows.length > 0 ? (
        <section className="space-y-4">
          <SectionTitle>{copy.problemsTitle}</SectionTitle>

          <Copy>{copy.problemsHint}</Copy>

          <RowList>{problemRows.map(renderRow)}</RowList>
        </section>
      ) : null}

      {goodRows.length > 0 ? (
        <section className="space-y-4">
          <SectionTitle>{copy.willSaveTitle}</SectionTitle>

          <RowList>{visibleRows.map(renderRow)}</RowList>

          {visibleRows.length < goodRows.length ? (
            <TextButton onClick={() => setShowsEveryRow(true)}>
              {fillCopy(copy.showAll, { count: goodRows.length })}
            </TextButton>
          ) : null}
        </section>
      ) : null}

      {errorMessage ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {goodRows.length > 0 ? (
          <Button disabled={isPending} onClick={onSave}>
            {isPending
              ? copy.saving
              : fillCopy(copy.save, { count: goodRows.length })}
          </Button>
        ) : null}

        <TextButton disabled={isPending} onClick={onBack}>
          {copy.fixList}
        </TextButton>
      </div>
    </div>
  );
}
