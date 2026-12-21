"use client";

import { useState, type SubmitEvent } from "react";
import {
  Button,
  Caption,
  ChoiceGroup,
  Copy,
  Notice,
  SectionTitle,
  Textarea,
} from "@/components/foundations";
import { sendStaffReportReplyAction } from "@/features/reports/actions";
import type { ReportMessageItem } from "@/features/reports/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { useReportAction } from "./use-report-action";

interface ReportConversationProps {
  reportId: string;
  messages: ReportMessageItem[];
}

export function ReportConversation({
  reportId,
  messages,
}: ReportConversationProps) {
  const { locale, dictionary } = useLocale();
  const reportCopy = dictionary.reports;
  const copy = reportCopy.staff;
  const [audience, setAudience] = useState<"public" | "internal">("public");
  const [replyText, setReplyText] = useState("");
  const { errorMessage, isPending, runAction } = useReportAction();
  const isInternalNote = audience === "internal";
  const placeholder = isInternalNote
    ? reportCopy.internalNotePlaceholder
    : reportCopy.staffReplyPlaceholder;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    runAction(
      () =>
        sendStaffReportReplyAction({
          reportId,
          message: replyText,
          isInternalNote,
        }),
      () => setReplyText(""),
    );
  }

  return (
    <section className="space-y-5">
      <SectionTitle>{reportCopy.messagesHeading}</SectionTitle>

      {messages.length === 0 ? (
        <Notice>{copy.noMessages}</Notice>
      ) : (
        <ul className="divide-y divide-border-default border-y border-border-default">
          {messages.map((message) => (
            <li key={message.id} className="space-y-1.5 py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <Caption tone="primary" emphasis>
                  {message.senderLabel}
                  {message.isInternalNote
                    ? `, ${reportCopy.internalNoteBadge}`
                    : ""}
                </Caption>

                <Caption>
                  {formatShortDateTime(message.createdAt, locale)}
                </Caption>
              </div>

              <Copy
                tone={message.isInternalNote ? "secondary" : "primary"}
                className="whitespace-pre-wrap wrap-break-word"
              >
                {message.message}
              </Copy>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        <ChoiceGroup
          name="reply-audience"
          label={copy.replyTo}
          options={[
            { value: "public", label: reportCopy.publicReplyOption },
            { value: "internal", label: reportCopy.internalNoteOption },
          ]}
          value={audience}
          onChange={setAudience}
        />

        <Textarea
          rows={3}
          required
          aria-label={placeholder}
          value={replyText}
          onChange={(event) => setReplyText(event.target.value)}
          placeholder={placeholder}
        />

        {errorMessage ? <Notice tone="danger">{errorMessage}</Notice> : null}

        <div className="flex items-center justify-between gap-4">
          <Caption>
            {isInternalNote ? copy.internalHint : copy.publicHint}
          </Caption>

          <Button type="submit" disabled={isPending} className="shrink-0">
            {isInternalNote ? copy.saveNote : reportCopy.sendReply}
          </Button>
        </div>
      </form>
    </section>
  );
}
