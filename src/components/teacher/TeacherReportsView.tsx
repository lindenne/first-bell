"use client";

import { ArrowRight } from "lucide-react";
import { useState } from "react";
import {
  Badge,
  CardLink,
  CardTitle,
  EmptyState,
  FilterPills,
  Kicker,
  Mono,
  Muted,
  PageTitle,
} from "@/components/foundations";
import type {
  ReportStatus,
  StaffReportListItem,
} from "@/features/reports/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";

interface TeacherReportsViewProps {
  reports: StaffReportListItem[];
  isCounselor: boolean;
}

type StatusFilter = "all" | ReportStatus;

function getStatusBadgeTone(status: ReportStatus) {
  if (status === "resolved") {
    return "green" as const;
  }

  if (status === "in_review") {
    return "blue" as const;
  }

  if (status === "dismissed") {
    return "neutral" as const;
  }

  return "orange" as const;
}

export function TeacherReportsView({
  reports,
  isCounselor,
}: TeacherReportsViewProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.reports;
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const filterOptions: Array<{ value: StatusFilter; label: string }> = [
    { value: "all", label: `${dictionary.common.all} (${reports.length})` },
    {
      value: "new",
      label: `${copy.statuses.new} (${reports.filter((item) => item.status === "new").length})`,
    },
    {
      value: "in_review",
      label: `${copy.statuses.in_review} (${reports.filter((item) => item.status === "in_review").length})`,
    },
    {
      value: "resolved",
      label: `${copy.statuses.resolved} (${reports.filter((item) => item.status === "resolved").length})`,
    },
    {
      value: "dismissed",
      label: `${copy.statuses.dismissed} (${reports.filter((item) => item.status === "dismissed").length})`,
    },
  ];

  const filteredReports = reports.filter(
    (reportItem) => statusFilter === "all" || reportItem.status === statusFilter,
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-default pb-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Kicker>{copy.kicker}</Kicker>

            {isCounselor ? (
              <Badge tone="green">{copy.counselorBadge}</Badge>
            ) : null}
          </div>

          <PageTitle>{copy.staffTitle}</PageTitle>
          <Muted>
            {isCounselor
              ? copy.staffCounselorSubtitle
              : copy.staffTeacherSubtitle}
          </Muted>
        </div>
      </header>

      {reports.length > 0 ? (
        <FilterPills
          contained
          options={filterOptions}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      ) : null}

      {filteredReports.length === 0 ? (
        <EmptyState
          title={copy.emptyInboxTitle}
          description={copy.emptyInboxDescription}
        />
      ) : (
        <div className="space-y-3">
          {filteredReports.map((reportItem) => (
            <CardLink
              key={reportItem.id}
              href={`/teacher/reports/${reportItem.id}`}
              accentTone={reportItem.status === "new" ? "orange" : "blue"}
              accentEdge="left"
              className="flex flex-wrap items-start justify-between gap-4"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={getStatusBadgeTone(reportItem.status)}>
                    {copy.statuses[reportItem.status]}
                  </Badge>

                  <Badge tone="neutral">
                    {copy.categories[reportItem.category]}
                  </Badge>

                  {reportItem.attachmentCount > 0 ? (
                    <Badge tone="blue" mono>
                      {reportItem.attachmentCount} file
                      {reportItem.attachmentCount > 1 ? "s" : ""}
                    </Badge>
                  ) : null}

                  <Mono>
                    {formatShortDateTime(reportItem.createdAt, locale)}
                  </Mono>
                </div>

                <CardTitle>{reportItem.location}</CardTitle>
                <Muted size="sm" className="line-clamp-2">
                  {reportItem.descriptionPreview}
                </Muted>
              </div>

              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-ink-secondary" />
            </CardLink>
          ))}
        </div>
      )}
    </div>
  );
}
