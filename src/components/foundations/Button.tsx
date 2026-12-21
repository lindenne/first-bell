import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { ButtonSize, ButtonVariant } from "./types";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-ink-primary text-ink-inverse border border-ink-primary hover:opacity-90",
  accent:
    "bg-accent-orange text-accent-on border border-accent-orange hover:bg-accent-orange-hover",
  light:
    "bg-brand-on-navy text-brand-shade border border-brand-on-navy hover:opacity-90",
  secondary:
    "bg-surface text-ink-primary border border-border-strong hover:bg-subtle",
  ghost:
    "bg-transparent text-ink-secondary border border-transparent hover:bg-subtle hover:text-ink-primary",
  danger:
    "bg-accent-danger-bg text-accent-danger border border-accent-danger hover:opacity-90",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3 py-1.5 text-xs",
  md: "min-h-11 px-4 py-2 text-sm",
  lg: "min-h-12 px-5 py-2.5 text-control",
};

export function getButtonClasses(options: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}): string {
  const variant = options.variant ?? "primary";
  const size = options.size ?? "md";
  const widthClass = options.fullWidth ? "w-full" : "";
  const extraClass = options.className ?? "";

  return `inline-flex items-center justify-center gap-2 rounded-control font-heading font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${widthClass} ${extraClass}`;
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  fullWidth = false,
  type = "button",
  className = "",
  ...restProps
}: ButtonProps) {
  return (
    <button
      type={type}
      className={getButtonClasses({ variant, size, fullWidth, className })}
      {...restProps}
    >
      {children}
    </button>
  );
}
