import type { HTMLAttributes, ReactNode } from "react";
import type { AccentTone, CardAccentEdge } from "./types";

interface PageContainerProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function PageContainer({
  children,
  className = "",
  ...restProps
}: PageContainerProps) {
  return (
    <div
      className={`mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-12 ${className}`}
      {...restProps}
    >
      {children}
    </div>
  );
}

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  accentTone?: AccentTone;
  accentEdge?: CardAccentEdge;
  padded?: boolean;
}

const ACCENT_BORDER_CLASSES: Record<
  CardAccentEdge,
  Record<AccentTone, string>
> = {
  left: {
    orange: "border-l-[3.5px] border-l-accent-orange",
    blue: "border-l-[3.5px] border-l-accent-blue",
    green: "border-l-[3.5px] border-l-accent-green",
  },
  top: {
    orange: "border-t-[3px] border-t-accent-orange",
    blue: "border-t-[3px] border-t-accent-blue",
    green: "border-t-[3px] border-t-accent-green",
  },
};

export function Card({
  children,
  accentTone,
  accentEdge = "left",
  padded = true,
  className = "",
  ...restProps
}: CardProps) {
  const paddingClass = padded ? "p-4 sm:p-5" : "";
  // The navy brand has no colored edges, so its cards keep a plain hairline.
  const accentClass = accentTone
    ? `${ACCENT_BORDER_CLASSES[accentEdge][accentTone]} in-data-[brand=navy]:border in-data-[brand=navy]:border-border-default`
    : "";

  return (
    <div
      className={`rounded-xl border border-border-default bg-surface ${paddingClass} ${accentClass} ${className}`}
      {...restProps}
    >
      {children}
    </div>
  );
}

interface InsetPanelProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function InsetPanel({
  children,
  className = "",
  ...restProps
}: InsetPanelProps) {
  return (
    <div
      className={`rounded-lg border border-border-default bg-elevated p-3 sm:p-4 ${className}`}
      {...restProps}
    >
      {children}
    </div>
  );
}

export function Divider({ className = "" }: { className?: string }) {
  return <hr className={`border-0 border-t border-border-default ${className}`} />;
}
