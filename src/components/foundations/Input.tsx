import type {
  InputHTMLAttributes,
  ReactNode,
  TextareaHTMLAttributes,
} from "react";
import { Caption } from "./Editorial";
import { Label } from "./Typography";

const SHARED_INPUT_CLASS =
  "w-full rounded-control border border-border-strong bg-surface px-3.5 text-control text-ink-primary sm:text-sm placeholder:text-ink-secondary transition-colors autofill:shadow-[inset_0_0_0_100rem_var(--bg-surface)] autofill:[-webkit-text-fill-color:var(--ink-primary)] focus:border-focus focus:outline-none aria-invalid:border-accent-danger disabled:opacity-50";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  compact?: boolean;
}

export function Input({
  compact = false,
  className = "",
  ...restProps
}: InputProps) {
  const sizeClass = compact ? "min-h-9 py-1.5" : "min-h-(--control-height) py-2";

  return (
    <input
      className={`${sizeClass} ${SHARED_INPUT_CLASS} ${className}`}
      {...restProps}
    />
  );
}

export function Textarea({
  className = "",
  rows = 4,
  ...restProps
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      rows={rows}
      className={`py-2.5 ${SHARED_INPUT_CLASS} resize-y ${className}`}
      {...restProps}
    />
  );
}

interface CheckboxProps {
  id?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}

export function Checkbox({
  id,
  checked,
  onChange,
  label,
  disabled = false,
}: CheckboxProps) {
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-start gap-2.5 select-none"
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.75 h-4 w-4 shrink-0 cursor-pointer accent-ink-primary disabled:opacity-50"
      />

      <Caption tone="primary">{label}</Caption>
    </label>
  );
}

interface FormFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}

export function FormField({
  id,
  label,
  hint,
  error,
  children,
}: FormFieldProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="block">
        {label}
      </Label>

      <div>{children}</div>

      {error ? (
        <Caption tone="danger" className="block">
          {error}
        </Caption>
      ) : null}

      {!error && hint ? <Caption className="block">{hint}</Caption> : null}
    </div>
  );
}

interface CheckRowProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  children: ReactNode;
}

/** A whole row that ticks, for picking several people or classes from a list. */
export function CheckRow({
  checked,
  onChange,
  disabled = false,
  children,
}: CheckRowProps) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-4 py-2.5 transition-colors has-disabled:cursor-not-allowed has-disabled:opacity-60">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4.5 w-4.5 shrink-0 cursor-pointer accent-ink-primary"
      />

      <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4">
        {children}
      </span>
    </label>
  );
}
