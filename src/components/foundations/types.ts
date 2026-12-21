export type ButtonVariant =
  | "primary"
  | "light"
  | "secondary"
  | "ghost"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg";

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
