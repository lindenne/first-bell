"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import {
  Button,
  Caption,
  ConfirmButton,
  Copy,
  Headline,
  Notice,
  SectionTitle,
  TextButton,
  Textarea,
} from "@/components/foundations";
import { AttachmentList } from "@/components/media/AttachmentList";
import { sendStudentReportReplyAction } from "@/features/reports/actions";
import type { StudentTrackedReport } from "@/features/reports/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface TrackedReportProps {
  code: string;
  report: StudentTrackedReport;
  isRefreshing: boolean;
  onRefresh: () => void;
  onClose: () => void;
  onForget: () => void;
}

export function TrackedReport({
  code,
  report,
  isRefreshing,
  onRefresh,
  onClose,
  onForget,
}: TrackedReportProps) {
  const { locale, dictionary } = useLocale();
  const reportCopy = dictionary.reports;
  const copy = reportCopy.student;
  const [replyText, setReplyText] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSending, startSending] = useTransition();
  const isPending = isSending || isRefreshing;

  const metaParts = [
    fillCopy(copy.sentTo, { name: report.recipientLabel }),
    report.incidentDate
      ? fillCopy(reportCopy.staff.happened, { date: report.incidentDate })
      : null,
    fillCopy(reportCopy.staff.sent, {
      date: formatShortDateTime(report.createdAt, locale) ?? "",
    }),
  ].filter(Boolean);

  function handleReply(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startSending(async () => {
      const result = await sendStudentReportReplyAction({
        trackingCode: code,
        message: replyText,
      });

      if (!result.ok) {
        setErrorMessage(dictionary.common.actionFailed);

        return;
      }

      setReplyText("");
      onRefresh();
    });
  }

  return (
    <div className="max-w-2xl space-y-10">
      <header className="space-y-2">
        <div className="pb-2 text-ink-secondary">
          <TextButton onClick={onClose}>{copy.back}</TextButton>
        </div>

        <Headline as="h1" className="wrap-break-word">
          {report.location}
        </Headline>

        <Copy tone="primary">{copy.statusMeaning[report.status]}</Copy>

        <Copy>{metaParts.join(". ")}</Copy>
      </header>

      <section className="space-y-4">
        <SectionTitle>{reportCopy.messagesHeading}</SectionTitle>

        {report.messages.length === 0 ? (
          <Notice>{copy.noReplies}</Notice>
        ) : (
          <ul className="divide-y divide-border-default border-y border-border-default">
            {report.messages.map((message) => (
              <li key={message.id} className="space-y-1.5 py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <Caption tone="primary" emphasis>
                    {message.senderRole === "student"
                      ? copy.you
                      : message.senderLabel}
                  </Caption>

                  <Caption>
                    {formatShortDateTime(message.createdAt, locale)}
                  </Caption>
                </div>

                <Copy
                  tone="primary"
                  className="whitespace-pre-wrap wrap-break-word"
                >
                  {message.message}
                </Copy>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={handleReply} className="space-y-3">
          <Textarea
            rows={3}
            required
            minLength={2}
            maxLength={2000}
            aria-label={reportCopy.studentReplyPlaceholder}
            value={replyText}
            onChange={(event) => setReplyText(event.target.value)}
            placeholder={reportCopy.studentReplyPlaceholder}
          />

          {errorMessage ? <Notice tone="danger">{errorMessage}</Notice> : null}

          <Button
            type="submit"
            className="w-full sm:w-auto"
            disabled={isPending}
          >
            {isPending ? dictionary.common.loading : reportCopy.sendReply}
          </Button>
        </form>
      </section>

      <section className="space-y-4">
        <SectionTitle>{copy.yourReport}</SectionTitle>

        <Copy className="whitespace-pre-wrap wrap-break-word border-t border-border-default pt-4">
          {report.description}
        </Copy>

        <AttachmentList attachments={report.attachments} reportCode={code} />
      </section>

      <section className="space-y-2 border-t border-border-default pt-5">
        <Caption className="block">
          {reportCopy.trackingCodeLabel}{" "}
          <Caption tone="primary" emphasis>
            {code}
          </Caption>
        </Caption>

        <Caption className="block">{copy.sharedDevice}</Caption>

        <ConfirmButton
          label={copy.forget}
          question={copy.forgetAsk}
          confirmLabel={copy.forgetConfirm}
          cancelLabel={dictionary.common.cancel}
          onConfirm={onForget}
        />
      </section>
    </div>
  );
}
