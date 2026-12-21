"use client";

import { Caption } from "@/components/foundations";
import { isCellBelowKkm } from "@/features/teacher/grade-summary";
import type { TeacherGradebookCell } from "@/features/teacher/types";
import { useLocale } from "@/lib/i18n/context";

interface ScoreTextProps {
  cell: TeacherGradebookCell | undefined;
  kkm: number;
  verbose?: boolean;
}

/** A score, or in words why there is none. The grid uses the short form. */
export function ScoreText({ cell, kkm, verbose = false }: ScoreTextProps) {
  const copy = useLocale().dictionary.teacher.grades;

  if (cell?.status === "graded" && cell.score !== null) {
    return (
      <Caption
        tone={isCellBelowKkm(cell, kkm) ? "danger" : "primary"}
        className="tabular-nums"
      >
        {verbose ? `${cell.score} / ${cell.maxScore}` : cell.score}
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

  return verbose ? (
    <Caption>{copy.notTurnedIn}</Caption>
  ) : (
    <Caption aria-label={copy.notTurnedIn}>–</Caption>
  );
}
