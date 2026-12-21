"use client";

import { useState } from "react";
import {
  Caption,
  FilterRow,
  Notice,
  PageHeader,
  RowLink,
  RowList,
} from "@/components/foundations";
import type {
  ReportStatus,
  StaffReportListItem,
} from "@/features/reports/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface TeacherReportsProps {
  reports: StaffReportListItem[];
  isCounselor: boolean;
}

type StatusFilter = "all" | ReportStatus;

const STATUS_FILTERS: StatusFilter[] = [
  "all",
  "new",
  "in_review",
  "resolved",
  "dismissed",
];

export function TeacherReports({ reports, isCounselor }: TeacherReportsProps) {
  const { locale, dictionary } = useLocale();
  const reportCopy = dictionary.reports;
  const copy = reportCopy.staff;
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  function getReports(status: StatusFilter): StaffReportListItem[] {
    return status === "all"
      ? reports
      : reports.filter((report) => report.status === status);
  }

  function describeReport(report: StaffReportListItem): string {
    const parts = [
      reportCopy.categories[report.category],
      formatShortDateTime(report.createdAt, locale),
    ];

    if (report.messageCount > 0) {
      parts.push(
        report.messageCount === 1
          ? copy.oneMessage
          : fillCopy(copy.messages, { count: report.messageCount }),
      );
    }

    if (report.attachmentCount > 0) {
      parts.push(
        report.attachmentCount === 1
          ? copy.oneFile
          : fillCopy(copy.files, { count: report.attachmentCount }),
      );
    }

    return parts.join(", ");
  }

  const visibleReports = getReports(statusFilter);

  return (
    <div className="space-y-8">
      <PageHeader
        title={reportCopy.staffTitle}
        meta={
          isCounselor
            ? reportCopy.staffCounselorSubtitle
            : reportCopy.staffTeacherSubtitle
        }
      />

      {reports.length === 0 ? (
        <Notice>{reportCopy.emptyInboxDescription}</Notice>
      ) : (
        <div className="space-y-3">
          <FilterRow
            label={copy.filterLabel}
            options={STATUS_FILTERS.map((status) => ({
              value: status,
              label:
                status === "all"
                  ? dictionary.common.all
                  : reportCopy.statuses[status],
              count: getReports(status).length,
            }))}
            value={statusFilter}
            onChange={setStatusFilter}
          />

          {visibleReports.length === 0 ? (
            <Notice>{copy.noMatch}</Notice>
          ) : (
            <RowList>
              {visibleReports.map((report) => (
                <li key={report.id}>
                  <RowLink href={`/teacher/reports/${report.id}`}>
                    <span className="min-w-0 flex-1 space-y-1">
                      <Caption
                        tone="primary"
                        emphasis
                        className="block wrap-break-word"
                      >
                        {report.location}
                      </Caption>

                      <Caption className="line-clamp-2 max-w-3xl">
                        {report.descriptionPreview}
                      </Caption>

                      <Caption className="block">
                        {describeReport(report)}
                      </Caption>
                    </span>

                    <Caption
                      tone={report.status === "new" ? "primary" : "secondary"}
                      emphasis={report.status === "new"}
                      className="shrink-0"
                    >
                      {reportCopy.statuses[report.status]}
                    </Caption>
                  </RowLink>
                </li>
              ))}
            </RowList>
          )}
        </div>
      )}
    </div>
  );
}
