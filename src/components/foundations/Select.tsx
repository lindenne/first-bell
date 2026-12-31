import { ChevronDown } from "lucide-react";
import type { ReactNode, SelectHTMLAttributes } from "react";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  children: ReactNode;
  fullWidth?: boolean;
}

export function Select({
  children,
  fullWidth = true,
  className = "",
  style,
  ...restProps
}: SelectProps) {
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
        className="min-h-(--control-height) w-full appearance-none rounded-control border border-border-strong bg-surface pl-3.5 pr-10 text-control text-ink-primary sm:text-sm transition-colors focus:border-focus focus:outline-none disabled:opacity-50"
        {...restProps}
      >
        {children}
      </select>

      <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
    </div>
  );
}
