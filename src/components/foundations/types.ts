export type AccentTone = "orange" | "blue" | "green";

export type BadgeTone = AccentTone | "neutral" | "danger";

export type ButtonVariant =
  | "primary"
  | "accent"
  | "light"
  | "secondary"
  | "ghost"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg";

export type CardAccentEdge = "left" | "top";

export interface NavMenuItem {
  href: string;
  title: string;
  description: string;
}
