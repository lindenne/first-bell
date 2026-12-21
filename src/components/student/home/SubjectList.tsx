"use client";

import {
  Caption,
  Notice,
  RowLink,
  RowList,
  SectionTitle,
} from "@/components/foundations";
import type { StudentSubjectCardItem } from "@/features/student/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface SubjectListProps {
  subjects: StudentSubjectCardItem[];
}

export function SubjectList({ subjects }: SubjectListProps) {
  const copy = useLocale().dictionary.student.home;

  return (
    <section className="space-y-5">
      <SectionTitle>{copy.subjectsTitle}</SectionTitle>

      {subjects.length === 0 ? (
        <Notice>{copy.noSubjects}</Notice>
      ) : (
        <RowList>
          {subjects.map((subject) => (
            <li key={subject.classSubjectId}>
              <RowLink href={`/student/subjects/${subject.classSubjectId}`}>
                <span className="min-w-0 flex-1">
                  <Caption tone="primary" emphasis className="block truncate">
                    {subject.subjectName}
                  </Caption>

                  <Caption className="block truncate">
                    {subject.teacherName}
                  </Caption>
                </span>

                <Caption
                  tone={subject.pendingCount > 0 ? "primary" : "secondary"}
                  emphasis={subject.pendingCount > 0}
                  className="shrink-0"
                >
                  {subject.pendingCount > 0
                    ? fillCopy(copy.subjectToDo, { count: subject.pendingCount })
                    : copy.subjectDone}
                </Caption>
              </RowLink>
            </li>
          ))}
        </RowList>
      )}
    </section>
  );
}
