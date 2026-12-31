"use client";

import { useState, type ReactNode, type SubmitEvent } from "react";
import {
  Button,
  Caption,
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
import { downloadCsv } from "@/lib/csv-download";
import { useLocale } from "@/lib/i18n/context";

interface PasteListFormProps {
  columns: string[];
  columnsHint: string;
  exampleRows: string[][];
  exampleFileName: string;
  text: string;
  errorMessage: string | null;
  isPending: boolean;
  onTextChange: (text: string) => void;
  onCheck: () => void;
  /** Choices above the example, such as who the list is about. */
  children?: ReactNode;
}

/** Shows the expected columns, then takes a pasted list or a CSV file. */
export function PasteListForm({
  columns,
  columnsHint,
  exampleRows,
  exampleFileName,
  text,
  errorMessage,
  isPending,
  onTextChange,
  onCheck,
  children,
}: PasteListFormProps) {
  const copy = useLocale().dictionary.admin.importPeople;
  const [fileNames, setFileNames] = useState<string[]>([]);

  async function handleFiles(files: File[]) {
    const [file] = files;

    if (file) {
      setFileNames([file.name]);
      onTextChange(await file.text());
    }
  }

  function handleDownloadExample() {
    const lines = [columns, ...exampleRows].map((cells) => cells.join(";"));

    // The mark at the start lets Excel read accents and names correctly.
    downloadCsv(`\uFEFF${lines.join("\r\n")}`, exampleFileName);
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    onCheck();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {children}

      <div className="space-y-3">
        <Caption tone="primary" className="block">
          {columnsHint}
        </Caption>

        <DataTable>
          <TableHead>
            {columns.map((column) => (
              <TableHeaderCell key={column}>{column}</TableHeaderCell>
            ))}
          </TableHead>

          <TableBody>
            {exampleRows.map((cells) => (
              <TableRow key={cells.join(" ")}>
                {cells.map((cell, cellIndex) => (
                  <TableCell key={columns[cellIndex]}>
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
