"use client";

import type { FilterRowOption } from "./types";

interface FilterRowProps<ValueType extends string | number> {
  label: string;
  options: Array<FilterRowOption<ValueType>>;
  value: ValueType;
  onChange: (nextValue: ValueType) => void;
}

/** Filters as plain words with counts. An empty group stays visible but quiet. */
export function FilterRow<ValueType extends string | number>({
  label,
  options,
  value,
  onChange,
}: FilterRowProps<ValueType>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex items-center gap-6 overflow-x-auto [scrollbar-width:none]"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="min-h-11 shrink-0 cursor-pointer whitespace-nowrap font-heading text-caption font-medium text-ink-secondary underline-offset-8 transition-colors hover:text-ink-primary aria-pressed:text-ink-primary aria-pressed:underline aria-pressed:decoration-2"
        >
          {option.label}{" "}
          <span className="font-normal tabular-nums">{option.count}</span>
        </button>
      ))}
    </div>
  );
}
