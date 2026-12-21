"use client";

import { useState, type SubmitEvent } from "react";
import {
  Button,
  Caption,
  ChoiceGroup,
  Copy,
  EditorialTitle,
  FormField,
  FormMessage,
  Input,
  Label,
  RowList,
  SectionTitle,
  TextButton,
} from "@/components/foundations";
import type { ImportKind, ImportRow } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { ImportPreviewRow } from "./ImportPreviewRow";

const PREVIEW_ROWS = 20;

type PasswordChoice = "different" | "shared";

interface ImportPreviewProps {
  kind: ImportKind;
  rows: ImportRow[];
  errorMessage: string | null;
  isPending: boolean;
  onBack: () => void;
  onSave: (sharedPassword: string | null) => void;
}

export function ImportPreview({
  kind,
  rows,
  errorMessage,
  isPending,
  onBack,
  onSave,
}: ImportPreviewProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.importPeople;
  const [passwordChoice, setPasswordChoice] =
    useState<PasswordChoice>("different");
  const [sharedPassword, setSharedPassword] = useState("");
  const [showsEveryRow, setShowsEveryRow] = useState(false);

  const newRows = rows.filter((row) => row.status === "new");
  const changedRows = rows.filter((row) => row.status === "changed");
  const unchangedCount = rows.filter(
    (row) => row.status === "unchanged",
  ).length;
  const problemRows = rows.filter((row) => row.status === "problem");
  const goodRows = [...changedRows, ...newRows];
  const visibleRows = showsEveryRow ? goodRows : goodRows.slice(0, PREVIEW_ROWS);

  const summary = [
    newRows.length > 0
      ? fillCopy(kind === "student" ? copy.newStudents : copy.newTeachers, {
          count: newRows.length,
        })
      : "",
    changedRows.length > 0
      ? fillCopy(copy.changedCount, { count: changedRows.length })
      : "",
    problemRows.length > 0
      ? fillCopy(copy.problemCount, { count: problemRows.length })
      : "",
  ]
    .filter(Boolean)
    .join(", ");

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave(passwordChoice === "shared" ? sharedPassword : null);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-10">
      <div className="space-y-2">
        <EditorialTitle>{summary || copy.nothingNew}</EditorialTitle>

        {unchangedCount > 0 ? (
          <Copy>{fillCopy(copy.unchangedCount, { count: unchangedCount })}</Copy>
        ) : null}
      </div>

      {problemRows.length > 0 ? (
        <section className="space-y-4">
          <SectionTitle>{copy.problemsTitle}</SectionTitle>

          <Copy>{copy.problemsHint}</Copy>

          <RowList>
            {problemRows.map((row) => (
              <ImportPreviewRow key={row.lineNumber} row={row} />
            ))}
          </RowList>
        </section>
      ) : null}

      {goodRows.length > 0 ? (
        <section className="space-y-4">
          <SectionTitle>{copy.willSaveTitle}</SectionTitle>

          <RowList>
            {visibleRows.map((row) => (
              <ImportPreviewRow key={row.lineNumber} row={row} />
            ))}
          </RowList>

          {visibleRows.length < goodRows.length ? (
            <TextButton onClick={() => setShowsEveryRow(true)}>
              {fillCopy(copy.showAll, { count: goodRows.length })}
            </TextButton>
          ) : null}
        </section>
      ) : null}

      {newRows.length > 0 ? (
        <section className="max-w-md space-y-4">
          <Label className="block">{copy.passwordTitle}</Label>

          <ChoiceGroup
            name="password-choice"
            label={copy.passwordTitle}
            options={[
              {
                value: "different",
                label: copy.passwordDifferent,
                emphasis: "strong",
              },
              {
                value: "shared",
                label: copy.passwordShared,
                emphasis: "strong",
              },
            ]}
            value={passwordChoice}
            onChange={setPasswordChoice}
          />

          {passwordChoice === "shared" ? (
            <FormField
              id="shared-password"
              label={dictionary.auth.passwordLabel}
              hint={copy.passwordSharedHint}
            >
              <Input
                id="shared-password"
                required
                minLength={6}
                maxLength={128}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                value={sharedPassword}
                onChange={(event) => setSharedPassword(event.target.value)}
              />
            </FormField>
          ) : (
            <Caption className="block">{copy.passwordDifferentHint}</Caption>
          )}
        </section>
      ) : null}

      {errorMessage ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {goodRows.length > 0 ? (
          <Button type="submit" disabled={isPending}>
            {isPending
              ? copy.saving
              : fillCopy(copy.save, { count: goodRows.length })}
          </Button>
        ) : null}

        <TextButton disabled={isPending} onClick={onBack}>
          {copy.fixList}
        </TextButton>
      </div>
    </form>
  );
}
