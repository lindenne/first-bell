import { ChevronDown } from "lucide-react";
import type { ReactNode, SelectHTMLAttributes } from "react";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  children: ReactNode;
  compact?: boolean;
  fullWidth?: boolean;
}

export function Select({
  children,
  compact = false,
  fullWidth = true,
  className = "",
  style,
  ...restProps
}: SelectProps) {
  const sizeClass = compact ? "min-h-9 py-1.5" : "min-h-11 py-2.5";
  const widthClass = fullWidth ? "w-full" : "w-auto";

  return (
    <div className={`relative ${widthClass} ${className}`}>
      <select
        style={{
          appearance: "none",
          WebkitAppearance: "none",
          MozAppearance: "none",
          ...style,
        }}
        className={`${sizeClass} w-full appearance-none rounded-control border border-border-strong bg-surface pl-3.5 pr-10 font-body text-sm text-ink-primary transition-colors focus:border-accent-orange focus:outline-none disabled:opacity-50`}
        {...restProps}
      >
        {children}
      </select>

      <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
    </div>
  );
}
