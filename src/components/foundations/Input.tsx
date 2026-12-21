import type {
  InputHTMLAttributes,
  ReactNode,
  TextareaHTMLAttributes,
} from "react";
import { InsetPanel } from "./Surface";
import { Body, Label, Muted } from "./Typography";

const SHARED_INPUT_CLASS =
  "w-full rounded-control border border-border-strong bg-surface px-3.5 font-body text-control text-ink-primary placeholder:text-ink-muted transition-colors autofill:shadow-[inset_0_0_0_100rem_var(--bg-surface)] autofill:[-webkit-text-fill-color:var(--ink-primary)] focus:border-focus focus:outline-none aria-invalid:border-accent-danger disabled:opacity-50";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  compact?: boolean;
}

export function Input({
  compact = false,
  className = "",
  ...restProps
}: InputProps) {
  const sizeClass = compact ? "min-h-9 py-1.5" : "min-h-(--control-height) py-2.5";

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
        className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-accent-orange disabled:opacity-50"
      />

      <Body className="text-xs">{label}</Body>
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
        <p className="font-heading text-xs text-accent-danger">{error}</p>
      ) : null}

      {!error && hint ? <Muted className="text-xs">{hint}</Muted> : null}
    </div>
  );
}

interface FormMessageProps {
  tone: "error" | "success";
  children: ReactNode;
  className?: string;
}

export function FormMessage({
  tone,
  children,
  className = "",
}: FormMessageProps) {
  const toneClass =
    tone === "error" ? "text-accent-danger" : "text-accent-green-ink";

  return (
    <InsetPanel className={className}>
      <Body className={`text-xs ${toneClass}`}>{children}</Body>
    </InsetPanel>
  );
}
