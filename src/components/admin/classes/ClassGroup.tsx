"use client";

import {
  Caption,
  RowLink,
  RowList,
  SectionTitle,
} from "@/components/foundations";
import type { AdminClassRow } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface ClassGroupProps {
  title: string;
  classes: AdminClassRow[];
}

/** Classes of one grade. What a class still misses is dark, the rest is grey. */
export function ClassGroup({ title, classes }: ClassGroupProps) {
  const copy = useLocale().dictionary.admin.classList;

  return (
    <section className="space-y-4">
      <SectionTitle>{title}</SectionTitle>

      <RowList>
        {classes.map((schoolClass) => (
          <li key={schoolClass.id}>
            <RowLink href={`/admin/classes/${schoolClass.id}`}>
              <span className="grid min-w-0 flex-1 grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 gap-y-0.5 sm:grid-cols-[6rem_minmax(0,1fr)_7rem_9rem] sm:items-center">
                <Caption tone="primary" emphasis className="truncate">
                  {schoolClass.name}
                </Caption>

                <Caption
                  tone={schoolClass.homeroomTeacherName ? "secondary" : "primary"}
                  className="truncate"
                >
                  {schoolClass.homeroomTeacherName ?? copy.noHomeroom}
                </Caption>

                <Caption
                  tone={schoolClass.studentCount > 0 ? "secondary" : "primary"}
                  className="col-start-2 sm:col-start-auto"
                >
                  {schoolClass.studentCount > 0
                    ? fillCopy(copy.studentCount, {
                        count: schoolClass.studentCount,
                      })
                    : copy.noStudents}
                </Caption>

                <Caption
                  tone={schoolClass.subjectCount > 0 ? "secondary" : "primary"}
                  className="col-start-2 sm:col-start-auto sm:text-right"
                >
                  {schoolClass.subjectCount > 0
                    ? fillCopy(copy.subjectCount, {
                        count: schoolClass.subjectCount,
                      })
                    : copy.noSubjects}
                </Caption>
              </span>
            </RowLink>
          </li>
        ))}
      </RowList>
    </section>
  );
}
