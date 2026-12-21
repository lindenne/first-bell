"use client";

import { ChoiceGroup, Label } from "@/components/foundations";
import { useLocale } from "@/lib/i18n/context";

export type GradeLevel = "7" | "8" | "9";

const GRADE_LEVELS: GradeLevel[] = ["7", "8", "9"];

interface GradeChoiceProps {
  value: GradeLevel;
  onChange: (gradeLevel: GradeLevel) => void;
}

export function GradeChoice({ value, onChange }: GradeChoiceProps) {
  const copy = useLocale().dictionary.admin.classList;

  return (
    <div className="space-y-1.5">
      <Label className="block">{copy.gradeLabel}</Label>

      <ChoiceGroup
        name="class-grade"
        label={copy.gradeLabel}
        options={GRADE_LEVELS.map((gradeLevel) => ({
          value: gradeLevel,
          label: gradeLevel,
          emphasis: "strong",
        }))}
        value={value}
        onChange={onChange}
      />
    </div>
  );
}
