import type { ChoiceOption } from "./types";

interface ChoiceGroupProps<ValueType extends string> {
  name: string;
  label: string;
  options: Array<ChoiceOption<ValueType>>;
  value: ValueType;
  onChange: (nextValue: ValueType) => void;
  disabled?: boolean;
  className?: string;
}

const SELECTED_CLASSES = {
  quiet:
    "has-checked:bg-subtle has-checked:text-ink-primary has-checked:border-border-strong",
  strong:
    "has-checked:bg-ink-primary has-checked:text-ink-inverse has-checked:border-ink-primary",
  danger:
    "has-checked:bg-accent-danger has-checked:text-ink-inverse has-checked:border-accent-danger",
};

/**
 * One choice from a few short words. Built on radio inputs so a long list has one
 * tab stop per row and the arrow keys change the answer.
 */
export function ChoiceGroup<ValueType extends string>({
  name,
  label,
  options,
  value,
  onChange,
  disabled = false,
  className = "",
}: ChoiceGroupProps<ValueType>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`grid auto-cols-fr grid-flow-col gap-1 ${className}`}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className={`relative flex min-h-11 cursor-pointer items-center justify-center whitespace-nowrap rounded-control border border-transparent px-3 font-heading text-caption font-medium text-ink-secondary transition-colors hover:text-ink-primary has-disabled:cursor-not-allowed has-disabled:opacity-60 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus ${SELECTED_CLASSES[option.emphasis ?? "quiet"]}`}
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            disabled={disabled}
            onChange={() => onChange(option.value)}
            className="absolute inset-0 cursor-pointer appearance-none opacity-0"
          />

          {option.label}
        </label>
      ))}
    </div>
  );
}
