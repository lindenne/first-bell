"use client";

import { PreviewLine } from "@/components/admin/import/PreviewLine";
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
    <PreviewLine
      line={fillCopy(copy.line, { number: row.lineNumber })}
      title={row.fullName || row.username || "–"}
      subtitle={row.fullName ? row.username : undefined}
      outcome={describeOutcome()}
      isProblem={row.problem !== null}
    />
  );
}
