"use client";

import { useState, type SubmitEvent } from "react";
import {
  Button,
  Notice,
  SectionTitle,
  Select,
} from "@/components/foundations";
import { updateReportStatusAction } from "@/features/reports/actions";
import type { ReportStatus } from "@/features/reports/types";
import { useLocale } from "@/lib/i18n/context";
import { useReportAction } from "./use-report-action";

interface ReportStatusFormProps {
  reportId: string;
  status: ReportStatus;
}

export function ReportStatusForm({ reportId, status }: ReportStatusFormProps) {
  const copy = useLocale().dictionary.reports;
  const [selectedStatus, setSelectedStatus] = useState(status);
  const { errorMessage, isPending, runAction } = useReportAction();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    runAction(() =>
      updateReportStatusAction({ reportId, status: selectedStatus }),
    );
  }

  return (
    <section className="space-y-5">
      <SectionTitle>{copy.statusLabel}</SectionTitle>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-3 border-t border-border-default pt-4"
      >
        <Select
          aria-label={copy.statusLabel}
          value={selectedStatus}
          onChange={(event) =>
            setSelectedStatus(event.target.value as ReportStatus)
          }
          className="min-w-0 flex-1"
        >
          <option value="new">{copy.statuses.new}</option>
          <option value="in_review">{copy.statuses.in_review}</option>
          <option value="resolved">{copy.statuses.resolved}</option>
          <option value="dismissed">{copy.statuses.dismissed}</option>
        </Select>

        <Button
          type="submit"
          variant="secondary"
          disabled={isPending || selectedStatus === status}
          className="shrink-0"
        >
          {copy.updateStatus}
        </Button>
      </form>

      {errorMessage ? <Notice tone="danger">{errorMessage}</Notice> : null}
    </section>
  );
}
