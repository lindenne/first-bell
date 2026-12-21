"use client";

import { formatRate } from "@/components/attendance/StudentAttendanceTable";
import {
  Caption,
  RowLink,
  RowList,
  SectionTitle,
} from "@/components/foundations";
import type { AdminAttendanceClassRow } from "@/features/attendance/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface ClassAttendanceGroupProps {
  gradeLevel: number;
  month: string;
  classes: AdminAttendanceClassRow[];
}

export function ClassAttendanceGroup({
  gradeLevel,
  month,
  classes,
}: ClassAttendanceGroupProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.attendance;

  return (
    <section className="space-y-4">
      <SectionTitle>
        {fillCopy(dictionary.admin.classList.gradeTitle, { grade: gradeLevel })}
      </SectionTitle>

      <RowList>
        {classes.map((schoolClass) => (
          <li key={schoolClass.classId}>
            <RowLink
              href={`/admin/attendance/${schoolClass.classId}?month=${month}`}
            >
              <span className="grid min-w-0 flex-1 grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 gap-y-0.5 sm:grid-cols-[6rem_minmax(0,1fr)_minmax(0,14rem)_8rem] sm:items-center">
                <Caption tone="primary" emphasis className="truncate">
                  {schoolClass.className}
                </Caption>

                <Caption className="truncate">
                  {schoolClass.homeroomTeacherName ??
                    dictionary.admin.classList.noHomeroom}
                </Caption>

                <Caption
                  tone="primary"
                  className="col-start-2 empty:hidden sm:col-start-auto sm:empty:block"
                >
                  {schoolClass.oftenAbsentCount > 0
                    ? fillCopy(copy.oftenAbsentCount, {
                        count: schoolClass.oftenAbsentCount,
                      })
                    : null}
                </Caption>

                <Caption className="col-start-2 sm:col-start-auto sm:text-right">
                  {fillCopy(copy.sessionCount, {
                    count: schoolClass.sessionCount,
                  })}
                </Caption>
              </span>

              <Caption
                tone="primary"
                emphasis
                className="w-12 shrink-0 text-right tabular-nums"
              >
                {formatRate(schoolClass.attendanceRate)}
              </Caption>
            </RowLink>
          </li>
        ))}
      </RowList>
    </section>
  );
}
