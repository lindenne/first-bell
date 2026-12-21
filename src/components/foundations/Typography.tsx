import type { HTMLAttributes, LabelHTMLAttributes, ReactNode } from "react";

type SectionTitleSize = "sm" | "md";

const SECTION_TITLE_SIZES: Record<SectionTitleSize, string> = {
  sm: "text-base",
  md: "text-lg sm:text-xl",
};

interface SectionTitleProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  size?: SectionTitleSize;
}

export function SectionTitle({
  children,
  size = "md",
  className = "",
  ...restProps
}: SectionTitleProps) {
  return (
    <h2
      className={`${SECTION_TITLE_SIZES[size]} font-medium tracking-tight text-ink-primary ${className}`}
      {...restProps}
    >
      {children}
    </h2>
  );
}

export function Label({
  children,
  className = "",
  ...restProps
}: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={`text-label font-medium text-ink-secondary ${className}`}
      {...restProps}
    >
      {children}
    </label>
  );
}
