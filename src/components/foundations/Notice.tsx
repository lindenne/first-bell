import type { ReactNode } from "react";
import { Caption } from "./Editorial";

interface NoticeProps {
  tone?: "secondary" | "danger";
  children: ReactNode;
}

/** One line in place of a list or form result, such as an empty state or an error. */
export function Notice({ tone = "secondary", children }: NoticeProps) {
  return (
    <Caption
      tone={tone}
      role={tone === "danger" ? "alert" : undefined}
      className={`block ${tone === "danger" ? "" : "border-y border-border-default py-4"}`}
    >
      {children}
    </Caption>
  );
}
