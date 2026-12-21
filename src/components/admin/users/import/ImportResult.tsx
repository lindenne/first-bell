"use client";

import {
  Button,
  Copy,
  EditorialTitle,
  TextButton,
  TextLink,
} from "@/components/foundations";
import type { ImportKind, ImportRunResult } from "@/features/admin/types";
import { downloadCsv } from "@/lib/csv-download";
import { escapeCsvCell } from "@/lib/gradebook-csv";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface ImportResultProps {
  kind: ImportKind;
  result: ImportRunResult;
  onStartOver: () => void;
}

export function ImportResult({ kind, result, onStartOver }: ImportResultProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.importPeople;
  const credentials = result.credentials ?? [];
  const createdCount = result.createdCount ?? 0;
  const changedCount = result.changedCount ?? 0;
  const skippedCount = result.skippedCount ?? 0;

  function handleDownload() {
    const lines = [
      [
        kind === "student" ? copy.studentNumber : copy.username,
        copy.name,
        kind === "student" ? copy.class : copy.classes,
        dictionary.auth.passwordLabel,
      ],
      ...credentials.map((account) => [
        account.username,
        account.fullName,
        account.className,
        account.password,
      ]),
    ].map((cells) => cells.map(escapeCsvCell).join(","));

    downloadCsv(
      `\uFEFF${lines.join("\r\n")}`,
      kind === "student" ? "akun-siswa.csv" : "akun-guru.csv",
    );
  }

  return (
    <section className="space-y-8">
      <div className="space-y-2">
        <EditorialTitle>
          {createdCount > 0
            ? fillCopy(copy.savedAccounts, { count: createdCount })
            : fillCopy(copy.savedChanges, { count: changedCount })}
        </EditorialTitle>

        {createdCount > 0 && changedCount > 0 ? (
          <Copy>{fillCopy(copy.savedChanges, { count: changedCount })}</Copy>
        ) : null}

        {skippedCount > 0 ? (
          <Copy>{fillCopy(copy.skipped, { count: skippedCount })}</Copy>
        ) : null}
      </div>

      {credentials.length > 0 ? (
        <div className="space-y-5 border-y border-border-default py-6">
          <Copy tone="primary">{copy.passwordsOnce}</Copy>

          <Button onClick={handleDownload}>{copy.downloadPasswords}</Button>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-x-8 gap-y-3">
        <TextLink href={`/admin/users?role=${kind}`}>
          {copy.seePeople}
        </TextLink>

        <TextButton onClick={onStartOver}>{copy.another}</TextButton>
      </div>
    </section>
  );
}
