"use client";

import {
  Caption,
  Copy,
  RowLink,
  RowList,
  SectionTitle,
} from "@/components/foundations";
import type { TeacherClassCardItem } from "@/features/teacher/types";
import { useLocale } from "@/lib/i18n/context";

interface TeacherClassListProps {
  classes: TeacherClassCardItem[];
}

export function TeacherClassList({ classes }: TeacherClassListProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.teacher.home;

  return (
    <section className="space-y-5">
      <SectionTitle>{copy.classesTitle}</SectionTitle>

      {classes.length === 0 ? (
        <Caption className="block border-y border-border-default py-4">
          {copy.noClasses}
        </Caption>
      ) : (
        <RowList>
          {classes.map((taughtClass) => (
            <li key={taughtClass.classSubjectId}>
              <RowLink href={`/teacher/classes/${taughtClass.classSubjectId}`}>
                <Copy tone="primary" emphasis className="w-12 shrink-0">
                  {taughtClass.className}
                </Copy>

                <span className="min-w-0 flex-1">
                  <Caption tone="primary" emphasis className="block truncate">
                    {taughtClass.subjectName}
                  </Caption>

                  <Caption className="block truncate">
                    {taughtClass.studentCount === 1
                      ? copy.oneStudent
                      : copy.studentCount.replace(
                          "{count}",
                          String(taughtClass.studentCount),
                        )}
                  </Caption>
                </span>

                {taughtClass.ungradedCount > 0 ? (
                  <Caption tone="primary" emphasis className="shrink-0">
                    {taughtClass.ungradedCount} {dictionary.teacher.toGrade}
                  </Caption>
                ) : (
                  <Caption className="shrink-0">{copy.nothingToGrade}</Caption>
                )}
              </RowLink>
            </li>
          ))}
        </RowList>
      )}
    </section>
  );
}
