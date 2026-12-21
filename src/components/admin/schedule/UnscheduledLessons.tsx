"use client";

import {
  Caption,
  RowButton,
  RowList,
  SectionTitle,
} from "@/components/foundations";
import type { AdminScheduleClassOption } from "@/features/schedule/types";
import { useLocale } from "@/lib/i18n/context";

interface UnscheduledLessonsProps {
  subjects: AdminScheduleClassOption["subjects"];
  onAdd: (classSubjectId: string) => void;
}

export function UnscheduledLessons({
  subjects,
  onAdd,
}: UnscheduledLessonsProps) {
  const copy = useLocale().dictionary.schedule;

  if (subjects.length === 0) {
    return null;
  }

  return (
    <section className="space-y-4">
      <SectionTitle>{copy.unscheduledTitle}</SectionTitle>

      <RowList>
        {subjects.map((subject) => (
          <li key={subject.classSubjectId}>
            <RowButton onClick={() => onAdd(subject.classSubjectId)}>
              <span className="min-w-0 flex-1">
                <Caption tone="primary" emphasis className="block">
                  {subject.subjectName}
                </Caption>

                <Caption className="block">{subject.teacherName}</Caption>
              </span>

              <Caption tone="primary" emphasis>
                {copy.addLesson}
              </Caption>
            </RowButton>
          </li>
        ))}
      </RowList>
    </section>
  );
}
