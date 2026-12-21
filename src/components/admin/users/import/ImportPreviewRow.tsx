"use client";

import { Caption } from "@/components/foundations";
import type { ImportRow } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface ImportPreviewRowProps {
  row: ImportRow;
}

export function ImportPreviewRow({ row }: ImportPreviewRowProps) {
  const copy = useLocale().dictionary.admin.importPeople;
  const classNames = row.classNames.join(", ");

  function describeOutcome(): string {
    if (row.problem) {
      return fillCopy(copy.problems[row.problem], { value: row.problemValue });
    }

    if (row.movedFrom) {
      return fillCopy(copy.moves, { from: row.movedFrom, to: classNames });
    }

    if (row.subjectName) {
      const lesson = `${row.subjectName} ${classNames}`;

      return row.replacedTeachers.length > 0
        ? fillCopy(copy.takesOver, {
            lesson,
            names: row.replacedTeachers.join(", "),
          })
        : lesson;
    }

    return classNames || copy.withoutClass;
  }

  return (
    <li className="grid gap-x-6 gap-y-0.5 py-3.5 sm:grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1.3fr)]">
      <Caption>{fillCopy(copy.line, { number: row.lineNumber })}</Caption>

      <span className="min-w-0">
        <Caption tone="primary" emphasis className="block wrap-break-word">
          {row.fullName || row.username || "–"}
        </Caption>

        {row.fullName ? (
          <Caption className="block wrap-break-word">{row.username}</Caption>
        ) : null}
      </span>

      <Caption
        tone={row.problem ? "danger" : "secondary"}
        className="min-w-0 wrap-break-word"
      >
        {describeOutcome()}
      </Caption>
    </li>
  );
}
