"use client";

import { useState } from "react";
import {
  Button,
  Caption,
  Copy,
  Headline,
  SectionTitle,
  TextButton,
} from "@/components/foundations";
import { useLocale } from "@/lib/i18n/context";

interface ReportSentProps {
  code: string;
  isPending: boolean;
  onOpen: () => void;
  onWriteAnother: () => void;
}

export function ReportSent({
  code,
  isPending,
  onOpen,
  onWriteAnother,
}: ReportSentProps) {
  const reportCopy = useLocale().dictionary.reports;
  const copy = reportCopy.student;
  const [isCopied, setIsCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setIsCopied(true);
    } catch {
      setIsCopied(false);
    }
  }

  return (
    <section className="space-y-6">
      <div role="status" className="space-y-2">
        <SectionTitle>{reportCopy.submittedTitle}</SectionTitle>

        <Copy>{copy.sentBody}</Copy>
      </div>

      <div className="space-y-2 border-y border-border-default py-5">
        <Caption className="block">{reportCopy.trackingCodeLabel}</Caption>

        <Headline as="p">{code}</Headline>

        <TextButton onClick={handleCopy}>
          {isCopied ? reportCopy.copied : reportCopy.copyCode}
        </TextButton>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button disabled={isPending} onClick={onOpen}>
          {copy.openReport}
        </Button>

        <Button variant="secondary" onClick={onWriteAnother}>
          {copy.writeAnother}
        </Button>
      </div>
    </section>
  );
}
