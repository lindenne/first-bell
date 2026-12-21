"use client";

import { useState, type SubmitEvent } from "react";
import {
  Button,
  Caption,
  ChoiceGroup,
  DataTable,
  FilePicker,
  FormField,
  FormMessage,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  Textarea,
  TextButton,
} from "@/components/foundations";
import type { ImportKind } from "@/features/admin/types";
import { downloadCsv } from "@/lib/csv-download";
import { useLocale } from "@/lib/i18n/context";

const EXAMPLE_ROWS: Record<ImportKind, string[][]> = {
  student: [
    ["260721", "Raka Mahendra", "7A"],
    ["260722", "Sinta Dewi", "7B"],
  ],
  teacher: [
    ["guru.sari", "Sari Wulandari", "Matematika", "7A, 7B"],
    ["guru.budi", "Budi Santoso", "IPA", "7A"],
  ],
};

interface ImportFormProps {
  kind: ImportKind;
  text: string;
  errorMessage: string | null;
  isPending: boolean;
  onKindChange: (kind: ImportKind) => void;
  onTextChange: (text: string) => void;
  onCheck: () => void;
}

export function ImportForm({
  kind,
  text,
  errorMessage,
  isPending,
  onKindChange,
  onTextChange,
  onCheck,
}: ImportFormProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.importPeople;
  const [fileNames, setFileNames] = useState<string[]>([]);
  const columns =
    kind === "student"
      ? [copy.studentNumber, copy.name, copy.class]
      : [copy.username, copy.name, copy.subject, copy.classes];

  async function handleFiles(files: File[]) {
    const [file] = files;

    if (file) {
      setFileNames([file.name]);
      onTextChange(await file.text());
    }
  }

  function handleDownloadExample() {
    const lines = [columns, ...EXAMPLE_ROWS[kind]].map((cells) =>
      cells.join(";"),
    );

    // The mark at the start lets Excel read accents and names correctly.
    downloadCsv(
      `\uFEFF${lines.join("\r\n")}`,
      kind === "student" ? "contoh-siswa.csv" : "contoh-guru.csv",
    );
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    onCheck();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <ChoiceGroup
        name="import-kind"
        label={copy.whoLabel}
        className="max-w-xs"
        options={[
          {
            value: "student",
            label: dictionary.roles.student,
            emphasis: "strong",
          },
          {
            value: "teacher",
            label: dictionary.roles.teacher,
            emphasis: "strong",
          },
        ]}
        value={kind}
        onChange={onKindChange}
      />

      <div className="space-y-3">
        <Caption tone="primary" className="block">
          {kind === "student" ? copy.studentColumns : copy.teacherColumns}
        </Caption>

        <DataTable plain>
          <TableHead plain>
            {columns.map((column) => (
              <TableHeaderCell key={column}>{column}</TableHeaderCell>
            ))}
          </TableHead>

          <TableBody>
            {EXAMPLE_ROWS[kind].map((cells) => (
              <TableRow key={cells[0]}>
                {cells.map((cell) => (
                  <TableCell key={cell}>
                    <Caption className="whitespace-nowrap">{cell}</Caption>
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </DataTable>

        <TextButton onClick={handleDownloadExample}>{copy.example}</TextButton>
      </div>

      <FormField
        id="import-text"
        label={copy.pasteLabel}
        hint={copy.pasteHint}
      >
        <Textarea
          id="import-text"
          rows={10}
          spellCheck={false}
          value={text}
          onChange={(event) => {
            onTextChange(event.target.value);
            setFileNames([]);
          }}
        />
      </FormField>

      <FilePicker
        id="import-file"
        label={copy.fileLabel}
        buttonLabel={copy.chooseFile}
        accept=".csv,.txt,text/csv,text/plain"
        fileNames={fileNames}
        onFilesSelected={handleFiles}
      />

      {errorMessage ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button type="submit" disabled={isPending || text.trim() === ""}>
          {isPending ? copy.checking : copy.check}
        </Button>

        <Caption>{copy.nothingSavedYet}</Caption>
      </div>
    </form>
  );
}
