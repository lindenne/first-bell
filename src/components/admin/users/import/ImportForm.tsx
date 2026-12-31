"use client";

import { PasteListForm } from "@/components/admin/import/PasteListForm";
import { ChoiceGroup } from "@/components/foundations";
import type { ImportKind } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";

const EXAMPLE_ROWS: Record<ImportKind, string[][]> = {
  student: [
    ["260721", "Raka Mahendra", "7A"],
    ["260722", "Sinta Dewi", "7B"],
  ],
  teacher: [
    ["guru.sari", "Sari Wulandari", "Matematika", "7A, 7B"],
    ["guru.budi", "Budi Santoso", "IPA", "7A"],
  ],
};

interface ImportFormProps {
  kind: ImportKind;
  text: string;
  errorMessage: string | null;
  isPending: boolean;
  onKindChange: (kind: ImportKind) => void;
  onTextChange: (text: string) => void;
  onCheck: () => void;
}

export function ImportForm({
  kind,
  text,
  errorMessage,
  isPending,
  onKindChange,
  onTextChange,
  onCheck,
}: ImportFormProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.importPeople;
  const columns =
    kind === "student"
      ? [copy.studentNumber, copy.name, copy.class]
      : [copy.username, copy.name, copy.subject, copy.classes];

  return (
    <PasteListForm
      columns={columns}
      columnsHint={
        kind === "student" ? copy.studentColumns : copy.teacherColumns
      }
      exampleRows={EXAMPLE_ROWS[kind]}
      exampleFileName={
        kind === "student" ? "contoh-siswa.csv" : "contoh-guru.csv"
      }
      text={text}
      errorMessage={errorMessage}
      isPending={isPending}
      onTextChange={onTextChange}
      onCheck={onCheck}
    >
      <ChoiceGroup
        name="import-kind"
        label={copy.whoLabel}
        className="max-w-xs"
        options={[
          {
            value: "student",
            label: dictionary.roles.student,
            emphasis: "strong",
          },
          {
            value: "teacher",
            label: dictionary.roles.teacher,
            emphasis: "strong",
          },
        ]}
        value={kind}
        onChange={onKindChange}
      />
    </PasteListForm>
  );
}
