"use client";

import { useState, useTransition } from "react";
import {
  Button,
  Copy,
  EditorialTitle,
  FormMessage,
  Notice,
  PageHeader,
} from "@/components/foundations";
import type {
  AdminAttendancePage,
  AdminAttendanceStudentRow,
} from "@/features/attendance/types";
import { downloadStudentAttendanceCsv } from "@/lib/attendance-csv-download";
import { formatMonthLabel } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { ClassAttendanceGroup } from "./ClassAttendanceGroup";
import { MonthSelect } from "./MonthSelect";
import { OftenAbsentList } from "./OftenAbsentList";

interface AdminAttendanceProps {
  page: AdminAttendancePage;
}

async function fetchStudents(
  month: string,
): Promise<AdminAttendanceStudentRow[] | null> {
  try {
    const response = await fetch(`/api/admin/attendance?month=${month}`, {
      cache: "no-store",
    });

    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

export function AdminAttendance({ page }: AdminAttendanceProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.attendance;
  const [hasDownloadFailed, setHasDownloadFailed] = useState(false);
  const [isDownloading, startDownload] = useTransition();
  const { attendanceRate, classes, month } = page;
  const monthLabel = formatMonthLabel(month, locale);
  const gradeLevels = Array.from(
    new Set(classes.map((schoolClass) => schoolClass.gradeLevel)),
  ).sort((firstGrade, secondGrade) => firstGrade - secondGrade);

  function handleDownload() {
    setHasDownloadFailed(false);

    startDownload(async () => {
      const students = await fetchStudents(month);

      if (!students) {
        setHasDownloadFailed(true);

        return;
      }

      downloadStudentAttendanceCsv(
        students,
        copy.wholeSchool,
        month,
        dictionary,
      );
    });
  }

  return (
    <div className="space-y-12">
      <PageHeader title={dictionary.admin.attendance}>
        <MonthSelect month={month} availableMonths={page.availableMonths} />

        <Button
          variant="secondary"
          disabled={isDownloading || attendanceRate === null}
          onClick={handleDownload}
        >
          {dictionary.teacher.exportCsvAction}
        </Button>
      </PageHeader>

      {hasDownloadFailed ? (
        <FormMessage tone="error">{copy.downloadFailed}</FormMessage>
      ) : null}

      {attendanceRate === null ? (
        <Notice>{copy.noSessionsInMonth}</Notice>
      ) : (
        <div className="space-y-2">
          <EditorialTitle>
            {fillCopy(copy.schoolRate, { rate: attendanceRate })}
          </EditorialTitle>

          <Copy>{fillCopy(copy.rateHint, { month: monthLabel })}</Copy>
        </div>
      )}

      {page.oftenAbsent.length > 0 ? (
        <OftenAbsentList students={page.oftenAbsent} month={month} />
      ) : null}

      {gradeLevels.map((gradeLevel) => (
        <ClassAttendanceGroup
          key={gradeLevel}
          gradeLevel={gradeLevel}
          month={month}
          classes={classes.filter(
            (schoolClass) => schoolClass.gradeLevel === gradeLevel,
          )}
        />
      ))}
    </div>
  );
}
