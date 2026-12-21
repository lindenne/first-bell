"use client";

import type { ReactNode } from "react";
import type { BadgeTone } from "./types";

export interface FilterPillOption<ValueType extends string | number> {
  value: ValueType;
  label: string;
}

export interface StatusPillOption<ValueType extends string> {
  value: ValueType;
  label: string;
  title?: string;
  tone: BadgeTone;
}

const ACTIVE_STATUS_TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "border-ink-primary bg-ink-primary text-ink-inverse",
  orange: "border-accent-orange bg-accent-orange-bg text-accent-orange-ink",
  blue: "border-accent-blue bg-accent-blue-bg text-accent-blue-ink",
  green: "border-accent-green bg-accent-green-bg text-accent-green-ink",
  danger: "border-accent-danger bg-accent-danger-bg text-accent-danger",
};

interface FilterPillsProps<ValueType extends string | number> {
  options: Array<FilterPillOption<ValueType>>;
  value: ValueType;
  onChange: (nextValue: ValueType) => void;
  contained?: boolean;
}

export function FilterPills<ValueType extends string | number>({
  options,
  value,
  onChange,
  contained = false,
}: FilterPillsProps<ValueType>) {
  const wrapperClass = contained
    ? "inline-flex flex-wrap items-center gap-1 rounded-lg border border-border-default bg-subtle p-1"
    : "flex flex-wrap items-center gap-1.5";

  return (
    <div className={wrapperClass}>
      {options.map((option) => {
        const isSelected = option.value === value;

        return (
          <button
            key={String(option.value)}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={isSelected}
            className={`min-h-8 rounded-md px-2.5 py-1 font-heading text-xs font-medium transition-colors cursor-pointer ${
              isSelected
                ? "bg-surface text-ink-primary"
                : "text-ink-secondary hover:text-ink-primary"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

interface SelectChipProps {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}

export function SelectChip({ selected, onClick, children }: SelectChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`rounded-lg border px-3 py-1.5 font-heading text-xs font-medium transition-colors cursor-pointer ${
        selected
          ? "border-accent-orange bg-accent-orange-bg text-accent-orange-ink"
          : "border-border-default bg-elevated text-ink-secondary hover:text-ink-primary"
      }`}
    >
      {selected ? "✓ " : ""}
      {children}
    </button>
  );
}

interface StatusPillsProps<ValueType extends string> {
  options: Array<StatusPillOption<ValueType>>;
  value: ValueType;
  onChange: (nextValue: ValueType) => void;
  disabled?: boolean;
}

export function StatusPills<ValueType extends string>({
  options,
  value,
  onChange,
  disabled = false,
}: StatusPillsProps<ValueType>) {
  return (
    <div className="inline-flex items-center gap-1.5">
      {options.map((option) => {
        const isSelected = option.value === value;
        const stateClasses = isSelected
          ? ACTIVE_STATUS_TONE_CLASSES[option.tone]
          : "border-border-default bg-surface text-ink-secondary hover:bg-subtle hover:text-ink-primary";

        return (
          <button
            key={option.value}
            type="button"
            title={option.title}
            disabled={disabled}
            aria-pressed={isSelected}
            onClick={() => onChange(option.value)}
            className={`min-h-9 min-w-9 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${stateClasses}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
