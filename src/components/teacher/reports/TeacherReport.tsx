"use client";

import { Copy, PageHeader, SectionTitle } from "@/components/foundations";
import { AttachmentList } from "@/components/media/AttachmentList";
import type { StaffReportDetail } from "@/features/reports/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { ReportConversation } from "./ReportConversation";
import { ReportStaff } from "./ReportStaff";
import { ReportStatusForm } from "./ReportStatusForm";

interface TeacherReportProps {
  detail: StaffReportDetail;
  isCounselor: boolean;
}

export function TeacherReport({ detail, isCounselor }: TeacherReportProps) {
  const { locale, dictionary } = useLocale();
  const reportCopy = dictionary.reports;
  const copy = reportCopy.staff;

  const metaParts = [
    reportCopy.categories[detail.category],
    detail.incidentDate
      ? fillCopy(copy.happened, { date: detail.incidentDate })
      : null,
    fillCopy(copy.sent, {
      date: formatShortDateTime(detail.createdAt, locale) ?? "",
    }),
  ].filter(Boolean);

  return (
    <div className="space-y-12">
      <PageHeader
        title={detail.location}
        parentHref="/teacher/reports"
        parentLabel={reportCopy.staffTitle}
        meta={metaParts.join(". ")}
      />

      <div className="grid grid-cols-1 gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
        <div className="space-y-12">
          <section className="space-y-5">
            <SectionTitle>{copy.whatHappened}</SectionTitle>

            <Copy
              tone="primary"
              className="whitespace-pre-wrap wrap-break-word border-t border-border-default pt-4"
            >
              {detail.description}
            </Copy>

            <AttachmentList attachments={detail.attachments} showImagePreviews />
          </section>

          <ReportConversation
            reportId={detail.id}
            messages={detail.messages}
          />
        </div>

        <div className="space-y-12">
          <ReportStatusForm
            key={detail.status}
            reportId={detail.id}
            status={detail.status}
          />

          <ReportStaff detail={detail} isCounselor={isCounselor} />
        </div>
      </div>
    </div>
  );
}
