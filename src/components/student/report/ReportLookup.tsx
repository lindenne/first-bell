"use client";

import { useState, type SubmitEvent } from "react";
import {
  Button,
  Caption,
  FormField,
  Input,
  Notice,
  RowButton,
  RowList,
  SectionTitle,
} from "@/components/foundations";
import { useLocale } from "@/lib/i18n/context";

interface ReportLookupProps {
  savedCodes: string[];
  isPending: boolean;
  errorMessage: string | null;
  onOpen: (code: string) => void;
}

export function ReportLookup({
  savedCodes,
  isPending,
  errorMessage,
  onOpen,
}: ReportLookupProps) {
  const reportCopy = useLocale().dictionary.reports;
  const copy = reportCopy.student;
  const [code, setCode] = useState("");

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    onOpen(code);
  }

  return (
    <div className="space-y-10">
      {savedCodes.length > 0 ? (
        <section className="space-y-4">
          <SectionTitle>{reportCopy.savedCodesLabel}</SectionTitle>

          <RowList>
            {savedCodes.map((savedCode) => (
              <li key={savedCode}>
                <RowButton
                  disabled={isPending}
                  onClick={() => onOpen(savedCode)}
                >
                  <Caption tone="primary" emphasis className="flex-1">
                    {savedCode}
                  </Caption>

                  <Caption>{copy.open}</Caption>
                </RowButton>
              </li>
            ))}
          </RowList>
        </section>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField
          id="lookup-code"
          label={reportCopy.enterCodeLabel}
          hint={copy.codeHint}
        >
          <Input
            id="lookup-code"
            required
            minLength={6}
            maxLength={40}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder={reportCopy.enterCodePlaceholder}
          />
        </FormField>

        {errorMessage ? <Notice tone="danger">{errorMessage}</Notice> : null}

        <Button
          type="submit"
          variant={savedCodes.length > 0 ? "secondary" : "primary"}
          className="w-full sm:w-auto"
          disabled={isPending}
        >
          {copy.openReport}
        </Button>
      </form>
    </div>
  );
}
