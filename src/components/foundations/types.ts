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

export interface ChoiceOption<ValueType extends string> {
  value: ValueType;
  label: string;
  emphasis?: "quiet" | "strong" | "danger";
}

export interface FilterRowOption<ValueType extends string | number> {
  value: ValueType;
  label: string;
  count: number;
}
