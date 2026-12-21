"use client";

import { Caption } from "@/components/foundations";
import { isCellBelowKkm } from "@/features/teacher/grade-summary";
import type { TeacherGradebookCell } from "@/features/teacher/types";
import { useLocale } from "@/lib/i18n/context";

interface ScoreTextProps {
  cell: TeacherGradebookCell | undefined;
  kkm: number;
}

/** A score, or in words why there is none. */
export function ScoreText({ cell, kkm }: ScoreTextProps) {
  const copy = useLocale().dictionary.teacher.grades;

  if (cell?.status === "graded" && cell.score !== null) {
    return (
      <Caption
        tone={isCellBelowKkm(cell, kkm) ? "danger" : "primary"}
      >
        {cell.score} / {cell.maxScore}
      </Caption>
    );
  }

  if (cell?.status === "submitted") {
    return (
      <Caption tone="primary" emphasis>
        {copy.toGrade}
      </Caption>
    );
  }

  return <Caption>{copy.notTurnedIn}</Caption>;
}
