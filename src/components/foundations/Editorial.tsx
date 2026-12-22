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
      className={`text-balance text-display md:whitespace-pre-line font-medium ${className}`}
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
      className={`whitespace-pre-line text-headline font-medium ${TONE_CLASSES[tone]} ${className}`}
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
      className={`whitespace-pre-line text-title font-medium ${TONE_CLASSES[tone]} ${className}`}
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
      className={`text-lead text-ink-primary ${className}`}
      {...restProps}
    >
      {children}
    </p>
  );
}

interface CopyProps extends TonedTextProps {
  as?: "p" | "h3";
}

export function Copy({
  children,
  tone = "secondary",
  as: TextElement = "p",
  emphasis = false,
  className = "",
  ...restProps
}: CopyProps) {
  return (
    <TextElement
      className={`text-copy ${TONE_CLASSES[tone]} ${
        emphasis ? "font-medium" : ""
      } ${className}`}
      {...restProps}
    >
      {children}
    </TextElement>
  );
}

interface CaptionProps extends TonedTextProps {
  as?: "span" | "h1";
}

export function Caption({
  children,
  tone = "secondary",
  as: TextElement = "span",
  emphasis = false,
  className = "",
  ...restProps
}: CaptionProps) {
  return (
    <TextElement
      className={`text-caption ${TONE_CLASSES[tone]} ${
        emphasis ? "font-medium" : ""
      } ${className}`}
      {...restProps}
    >
      {children}
    </TextElement>
  );
}
