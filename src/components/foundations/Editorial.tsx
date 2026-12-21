import type { HTMLAttributes, ReactNode } from "react";

interface EditorialTextProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
}

type TextTone = "primary" | "secondary" | "inherit" | "onNavy" | "danger";

interface TonedTextProps extends EditorialTextProps {
  tone?: TextTone;
  emphasis?: boolean;
}

interface TitleProps extends EditorialTextProps {
  tone?: TextTone;
  as?: "h1" | "h2" | "p";
}

const TONE_CLASSES: Record<TextTone, string> = {
  primary: "text-ink-primary",
  secondary: "text-ink-secondary",
  inherit: "text-current",
  onNavy: "text-brand-on-navy",
  danger: "text-accent-danger",
};

export function DisplayTitle({
  children,
  className = "",
  ...restProps
}: EditorialTextProps) {
  return (
    <h1
      className={`text-balance font-heading text-display md:whitespace-pre-line font-medium ${className}`}
      {...restProps}
    >
      {children}
    </h1>
  );
}

export function Headline({
  children,
  tone = "primary",
  as: TitleElement = "h2",
  className = "",
  ...restProps
}: TitleProps) {
  return (
    <TitleElement
      className={`whitespace-pre-line font-heading text-headline font-medium ${TONE_CLASSES[tone]} ${className}`}
      {...restProps}
    >
      {children}
    </TitleElement>
  );
}

export function EditorialTitle({
  children,
  tone = "primary",
  as: TitleElement = "h2",
  className = "",
  ...restProps
}: TitleProps) {
  return (
    <TitleElement
      className={`whitespace-pre-line font-heading text-title font-medium ${TONE_CLASSES[tone]} ${className}`}
      {...restProps}
    >
      {children}
    </TitleElement>
  );
}

export function LeadText({
  children,
  className = "",
  ...restProps
}: EditorialTextProps) {
  return (
    <p
      className={`font-body text-lead text-ink-primary ${className}`}
      {...restProps}
    >
      {children}
    </p>
  );
}

export function Copy({
  children,
  tone = "secondary",
  emphasis = false,
  className = "",
  ...restProps
}: TonedTextProps) {
  return (
    <p
      className={`font-body text-copy ${TONE_CLASSES[tone]} ${
        emphasis ? "font-medium" : ""
      } ${className}`}
      {...restProps}
    >
      {children}
    </p>
  );
}

export function Caption({
  children,
  tone = "secondary",
  emphasis = false,
  className = "",
  ...restProps
}: TonedTextProps) {
  return (
    <span
      className={`font-body text-caption ${TONE_CLASSES[tone]} ${
        emphasis ? "font-medium" : ""
      } ${className}`}
      {...restProps}
    >
      {children}
    </span>
  );
}
