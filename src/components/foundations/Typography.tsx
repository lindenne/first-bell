import type { HTMLAttributes, LabelHTMLAttributes, ReactNode } from "react";

interface TextElementProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
}

type SectionTitleSize = "sm" | "md";
type CardTitleSize = "xs" | "sm" | "md" | "lg";
type BodySize = "sm" | "md";
type MutedSize = "sm" | "md";
type MonoSize = "sm" | "md";

const SECTION_TITLE_SIZES: Record<SectionTitleSize, string> = {
  sm: "text-base",
  md: "text-lg sm:text-xl",
};

const CARD_TITLE_SIZES: Record<CardTitleSize, string> = {
  xs: "text-xs",
  sm: "text-sm",
  md: "text-base",
  lg: "text-base sm:text-lg",
};

const BODY_SIZES: Record<BodySize, string> = {
  sm: "text-xs",
  md: "text-sm",
};

const MUTED_SIZES: Record<MutedSize, string> = {
  sm: "text-xs",
  md: "text-xs sm:text-sm",
};

const MONO_SIZES: Record<MonoSize, string> = {
  sm: "text-xs",
  md: "text-base",
};

export function PageTitle({
  children,
  className = "",
  ...restProps
}: TextElementProps) {
  return (
    <h1
      className={`font-heading text-2xl sm:text-3xl font-semibold tracking-tight text-ink-primary ${className}`}
      {...restProps}
    >
      {children}
    </h1>
  );
}

interface SectionTitleProps extends TextElementProps {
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
      className={`font-heading ${SECTION_TITLE_SIZES[size]} font-semibold tracking-tight text-ink-primary ${className}`}
      {...restProps}
    >
      {children}
    </h2>
  );
}

interface CardTitleProps extends TextElementProps {
  size?: CardTitleSize;
}

export function CardTitle({
  children,
  size = "md",
  className = "",
  ...restProps
}: CardTitleProps) {
  return (
    <h3
      className={`font-heading ${CARD_TITLE_SIZES[size]} font-semibold leading-snug text-ink-primary ${className}`}
      {...restProps}
    >
      {children}
    </h3>
  );
}

export function Kicker({
  children,
  className = "",
  ...restProps
}: TextElementProps) {
  return (
    <p
      className={`font-heading text-xs font-semibold uppercase tracking-wider text-accent-orange ${className}`}
      {...restProps}
    >
      {children}
    </p>
  );
}

interface BodyProps extends TextElementProps {
  size?: BodySize;
}

export function Body({
  children,
  size = "md",
  className = "",
  ...restProps
}: BodyProps) {
  return (
    <p
      className={`font-body ${BODY_SIZES[size]} leading-relaxed text-ink-primary ${className}`}
      {...restProps}
    >
      {children}
    </p>
  );
}

interface MutedProps extends TextElementProps {
  size?: MutedSize;
}

export function Muted({
  children,
  size = "md",
  className = "",
  ...restProps
}: MutedProps) {
  return (
    <p
      className={`font-body ${MUTED_SIZES[size]} leading-relaxed text-ink-secondary ${className}`}
      {...restProps}
    >
      {children}
    </p>
  );
}

export function Label({
  children,
  className = "",
  ...restProps
}: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={`font-heading text-label font-medium text-ink-secondary ${className}`}
      {...restProps}
    >
      {children}
    </label>
  );
}

interface MonoProps extends TextElementProps {
  size?: MonoSize;
  inheritColor?: boolean;
  emphasis?: boolean;
}

export function Mono({
  children,
  size = "sm",
  inheritColor = false,
  emphasis = false,
  className = "",
  ...restProps
}: MonoProps) {
  const colorClass = inheritColor
    ? "text-current"
    : emphasis
      ? "font-semibold text-ink-primary"
      : "text-ink-secondary";

  return (
    <span
      className={`font-mono ${MONO_SIZES[size]} tabular-nums ${colorClass} ${className}`}
      {...restProps}
    >
      {children}
    </span>
  );
}
