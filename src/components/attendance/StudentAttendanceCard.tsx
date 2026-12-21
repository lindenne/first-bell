"use client";

import { ClipboardCheck } from "lucide-react";
import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  CardTitle,
  Dialog,
  DialogContent,
  InsetPanel,
  Mono,
  Muted,
  SectionTitle,
} from "@/components/foundations";
import type {
  AttendanceStatus,
  StudentPersonalAttendanceSummary,
} from "@/features/attendance/types";
import { formatIsoDateLabel, formatMonthLabel } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";

interface StudentAttendanceCardProps {
  summary: StudentPersonalAttendanceSummary;
}

export function StudentAttendanceCard({ summary }: StudentAttendanceCardProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.attendance;
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  if (summary.totalSessions === 0 && summary.recentHistory.length === 0) {
    return null;
  }

  function getStatusBadge(status: AttendanceStatus) {
    if (status === "present") {
      return <Badge tone="green">{copy.statusPresent}</Badge>;
    }

    if (status === "sick") {
      return <Badge tone="blue">{copy.statusSick}</Badge>;
    }

    if (status === "excused") {
      return <Badge tone="orange">{copy.statusExcused}</Badge>;
    }

    return <Badge tone="danger">{copy.statusAbsent}</Badge>;
  }

  return (
    <section>
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-accent-green" />

            <SectionTitle size="sm">{copy.studentCardTitle}</SectionTitle>

            {summary.attendanceRate !== null ? (
              <Badge
                tone={summary.attendanceRate >= 80 ? "green" : "orange"}
                mono
              >
                {summary.attendanceRate}%
              </Badge>
            ) : null}
          </div>

          <Button
            size="sm"
            variant="ghost"
            onClick={() => setIsHistoryOpen(true)}
          >
            {copy.viewHistoryAction}
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <InsetPanel className="space-y-0.5 p-2.5 text-center">
            <CardTitle size="md">{summary.presentCount}</CardTitle>
            <Muted size="sm">{copy.statusPresent}</Muted>
          </InsetPanel>

          <InsetPanel className="space-y-0.5 p-2.5 text-center">
            <CardTitle size="md">{summary.sickCount}</CardTitle>
            <Muted size="sm">{copy.statusSick}</Muted>
          </InsetPanel>

          <InsetPanel className="space-y-0.5 p-2.5 text-center">
            <CardTitle size="md">{summary.excusedCount}</CardTitle>
            <Muted size="sm">{copy.statusExcused}</Muted>
          </InsetPanel>

          <InsetPanel className="space-y-0.5 p-2.5 text-center">
            <CardTitle size="md">{summary.absentCount}</CardTitle>
            <Muted size="sm">{copy.statusAbsent}</Muted>
          </InsetPanel>
        </div>
      </Card>

      <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
        <DialogContent
          title={copy.historyDialogTitle}
          description={formatMonthLabel(summary.month, locale)}
          closeLabel={dictionary.common.close}
          size="lg"
        >
          {summary.recentHistory.length === 0 ? (
            <Muted>{copy.noHistoryText}</Muted>
          ) : (
            <div className="max-h-[60vh] space-y-2.5 overflow-y-auto pr-1">
              {summary.recentHistory.map((item) => (
                <InsetPanel
                  key={item.recordId}
                  className="flex flex-wrap items-start justify-between gap-2.5"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle size="xs">{item.subjectName}</CardTitle>
                      <Mono>{item.subjectCode}</Mono>
                    </div>

                    <Mono>{formatIsoDateLabel(item.sessionDate, locale)}</Mono>

                    {item.note ? <Muted size="sm">{item.note}</Muted> : null}
                  </div>

                  {getStatusBadge(item.status)}
                </InsetPanel>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
