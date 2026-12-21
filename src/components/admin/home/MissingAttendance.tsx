"use client";

import { useState } from "react";
import {
  Caption,
  Notice,
  RowList,
  SectionTitle,
  TextButton,
} from "@/components/foundations";
import type { AdminTodayLesson } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";

const PREVIEW_COUNT = 5;

interface MissingAttendanceProps {
  lessons: AdminTodayLesson[];
  isReady: boolean;
}

/** Lessons that are over but have no attendance, with who to remind. */
export function MissingAttendance({
  lessons,
  isReady,
}: MissingAttendanceProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.home;
  const [isShowingAll, setIsShowingAll] = useState(false);
  const visibleLessons = isShowingAll
    ? lessons
    : lessons.slice(0, PREVIEW_COUNT);

  return (
    <section className="space-y-5">
      <div className="flex items-baseline justify-between gap-4">
        <SectionTitle>{copy.missingTitle}</SectionTitle>

        {lessons.length > PREVIEW_COUNT ? (
          <TextButton onClick={() => setIsShowingAll((isAll) => !isAll)}>
            {isShowingAll
              ? dictionary.teacher.home.showLess
              : dictionary.teacher.home.showAll.replace(
                  "{count}",
                  String(lessons.length),
                )}
          </TextButton>
        ) : null}
      </div>

      {isReady && lessons.length === 0 ? (
        <Notice>{copy.nothingMissing}</Notice>
      ) : null}

      {lessons.length > 0 ? (
        <RowList>
          {visibleLessons.map((lesson) => (
            <li key={lesson.id} className="flex gap-4 py-3.5">
              <Caption className="w-12 shrink-0">{lesson.startTime}</Caption>

              <div className="min-w-0 flex-1">
                <Caption tone="primary" emphasis className="block truncate">
                  {lesson.className} {lesson.subjectName}
                </Caption>

                <Caption className="block truncate">
                  {lesson.teacherName}
                </Caption>
              </div>
            </li>
          ))}
        </RowList>
      ) : null}
    </section>
  );
}
