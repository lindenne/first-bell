"use client";

import {
  Button,
  Caption,
  Copy,
  SectionTitle,
} from "@/components/foundations";
import { AttachmentList } from "@/components/media/AttachmentList";
import type { StudentAssignmentDetail } from "@/features/student/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface SentAnswerProps {
  detail: StudentAssignmentDetail;
  onChange: () => void;
}

/** What the student handed in, shown as sent so they know it arrived. */
export function SentAnswer({ detail, onChange }: SentAnswerProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.student;
  const sentAt = formatShortDateTime(detail.submittedAt, locale);

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <SectionTitle>{copy.yourSubmissionTitle}</SectionTitle>

        {sentAt ? (
          <Caption className="block">
            {fillCopy(dictionary.teacher.assignment.turnedInAt, {
              date: sentAt,
            })}
          </Caption>
        ) : null}
      </div>

      {detail.answerText ? (
        <Copy
          tone="primary"
          className="whitespace-pre-wrap wrap-break-word border-t border-border-default pt-4"
        >
          {detail.answerText}
        </Copy>
      ) : null}

      <AttachmentList attachments={detail.attachments} />

      {detail.status === "submitted" ? (
        <div className="space-y-3 pt-2">
          <Button
            variant="secondary"
            className="w-full sm:w-auto"
            onClick={onChange}
          >
            {copy.updateAnswer}
          </Button>

          <Caption className="block">{copy.work.changeHint}</Caption>
        </div>
      ) : null}
    </section>
  );
}
