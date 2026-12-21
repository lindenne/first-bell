import type { HTMLAttributes, ReactNode } from "react";
import type { BadgeTone } from "./types";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
  tone?: BadgeTone;
  mono?: boolean;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  orange: "bg-accent-orange-bg text-accent-orange-ink",
  blue: "bg-accent-blue-bg text-accent-blue-ink",
  green: "bg-accent-green-bg text-accent-green-ink",
  neutral: "bg-subtle text-ink-secondary",
  danger: "bg-accent-danger-bg text-accent-danger",
};

export function Badge({
  children,
  tone = "neutral",
  mono = false,
  className = "",
  ...restProps
}: BadgeProps) {
  const fontClass = mono ? "font-mono tabular-nums" : "font-heading";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${fontClass} ${TONE_CLASSES[tone]} ${className}`}
      {...restProps}
    >
      {children}
    </span>
  );
}
