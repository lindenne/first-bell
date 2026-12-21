import type { ChoiceOption } from "./types";

interface AnswerChoicesProps<ValueType extends string> {
  name: string;
  label: string;
  options: Array<ChoiceOption<ValueType>>;
  value: ValueType | null;
  onChange: (nextValue: ValueType) => void;
}

const LETTERS = ["A", "B", "C", "D"];

/** Exam answers as full width rows, large enough to tap without a mistake. */
export function AnswerChoices<ValueType extends string>({
  name,
  label,
  options,
  value,
  onChange,
}: AnswerChoicesProps<ValueType>) {
  return (
    <div role="radiogroup" aria-label={label} className="space-y-2.5">
      {options.map((option, optionIndex) => (
        <label
          key={option.value}
          className="group relative flex min-h-14 cursor-pointer items-center gap-4 rounded-control border border-border-strong px-4 py-3 font-body text-base text-ink-primary transition-colors hover:bg-subtle has-checked:border-ink-primary has-checked:bg-ink-primary has-checked:text-ink-inverse has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus"
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
            className="absolute inset-0 cursor-pointer appearance-none opacity-0"
          />

          <span className="w-4 shrink-0 font-heading font-medium text-ink-secondary group-has-checked:text-ink-inverse">
            {LETTERS[optionIndex] ?? option.value}
          </span>

          <span className="min-w-0 wrap-break-word">{option.label}</span>
        </label>
      ))}
    </div>
  );
}
