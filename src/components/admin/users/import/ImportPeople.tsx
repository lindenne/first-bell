"use client";

import { useState, useTransition } from "react";
import { PageHeader } from "@/components/foundations";
import {
  previewImportAction,
  runImportAction,
} from "@/features/admin/import-actions";
import type {
  ImportKind,
  ImportRow,
  ImportRunResult,
} from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { ImportForm } from "./ImportForm";
import { ImportPreview } from "./ImportPreview";
import { ImportResult } from "./ImportResult";

interface ImportPeopleProps {
  initialKind: ImportKind;
}

/** Paste, check, save. Nothing is stored before the last step. */
export function ImportPeople({ initialKind }: ImportPeopleProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.importPeople;
  const [kind, setKind] = useState<ImportKind>(initialKind);
  const [text, setText] = useState("");
  const [rows, setRows] = useState<ImportRow[] | null>(null);
  const [result, setResult] = useState<ImportRunResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleCheck() {
    setErrorMessage(null);

    startTransition(async () => {
      const preview = await previewImportAction({ kind, text });

      if (!preview.ok || !preview.rows) {
        setErrorMessage(preview.error ?? dictionary.common.actionFailed);

        return;
      }

      setRows(preview.rows);
      window.scrollTo({ top: 0 });
    });
  }

  function handleSave(sharedPassword: string | null) {
    setErrorMessage(null);

    startTransition(async () => {
      const savedResult = await runImportAction({ kind, text, sharedPassword });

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
        parentHref="/admin/users"
        parentLabel={dictionary.admin.users}
        title={copy.title}
        meta={rows ? undefined : copy.lead}
      />

      {result ? (
        <ImportResult kind={kind} result={result} onStartOver={startOver} />
      ) : null}

      {!result && rows ? (
        <ImportPreview
          kind={kind}
          rows={rows}
          errorMessage={errorMessage}
          isPending={isPending}
          onBack={() => setRows(null)}
          onSave={handleSave}
        />
      ) : null}

      {!result && !rows ? (
        <ImportForm
          kind={kind}
          text={text}
          errorMessage={errorMessage}
          isPending={isPending}
          onKindChange={setKind}
          onTextChange={setText}
          onCheck={handleCheck}
        />
      ) : null}
    </div>
  );
}
