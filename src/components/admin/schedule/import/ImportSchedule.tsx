"use client";

import { useState, useTransition } from "react";
import { PasteListForm } from "@/components/admin/import/PasteListForm";
import { PageHeader } from "@/components/foundations";
import {
  previewScheduleImportAction,
  runScheduleImportAction,
} from "@/features/schedule/import-actions";
import type {
  ScheduleImportResult,
  ScheduleImportRow,
} from "@/features/schedule/types";
import { useLocale } from "@/lib/i18n/context";
import { SchedulePreview } from "./SchedulePreview";
import { ScheduleResult } from "./ScheduleResult";

/** Paste, check, save. Nothing is stored before the last step. */
export function ImportSchedule() {
  const { dictionary } = useLocale();
  const copy = dictionary.schedule;
  const [text, setText] = useState("");
  const [rows, setRows] = useState<ScheduleImportRow[] | null>(null);
  const [result, setResult] = useState<ScheduleImportResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleCheck() {
    setErrorMessage(null);

    startTransition(async () => {
      const preview = await previewScheduleImportAction(text);

      if (!preview.ok || !preview.rows) {
        setErrorMessage(preview.error ?? dictionary.common.actionFailed);

        return;
      }

      setRows(preview.rows);
      window.scrollTo({ top: 0 });
    });
  }

  function handleSave() {
    setErrorMessage(null);

    startTransition(async () => {
      const savedResult = await runScheduleImportAction(text);

      if (!savedResult.ok) {
        setErrorMessage(savedResult.error ?? dictionary.common.actionFailed);

        return;
      }

      setResult(savedResult);
      window.scrollTo({ top: 0 });
    });
  }

  function startOver() {
    setText("");
    setRows(null);
    setResult(null);
  }

  return (
    <div className="max-w-4xl space-y-10">
      <PageHeader
        parentHref="/admin/schedule"
        parentLabel={dictionary.admin.schedule}
        title={copy.importList.title}
        meta={rows ? undefined : copy.importList.lead}
      />

      {result ? (
        <ScheduleResult result={result} onStartOver={startOver} />
      ) : null}

      {!result && rows ? (
        <SchedulePreview
          rows={rows}
          errorMessage={errorMessage}
          isPending={isPending}
          onBack={() => setRows(null)}
          onSave={handleSave}
        />
      ) : null}

      {!result && !rows ? (
        <PasteListForm
          columns={copy.importList.columns}
          columnsHint={copy.importList.columnsHint}
          exampleRows={[
            ["7A", copy.days[1], "07:30", "08:10", "Matematika", "7A"],
            ["7A", copy.days[1], "08:10", "08:50", "IPA", "Lab IPA"],
          ]}
          exampleFileName="contoh-jadwal.csv"
          text={text}
          errorMessage={errorMessage}
          isPending={isPending}
          onTextChange={setText}
          onCheck={handleCheck}
        />
      ) : null}
    </div>
  );
}
