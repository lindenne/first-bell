"use client";

import type { ReactNode } from "react";
import { useLocale } from "@/lib/i18n/context";
import { translateServerMessage } from "@/lib/i18n/server-messages";
import { Caption } from "./Editorial";

interface NoticeProps {
  tone?: "secondary" | "danger";
  children: ReactNode;
}

/** One line in place of a list or form result, such as an empty state or an error. */
export function Notice({ tone = "secondary", children }: NoticeProps) {
  const { locale } = useLocale();
  const content =
    tone === "danger" && typeof children === "string"
      ? translateServerMessage(children, locale)
      : children;

  return (
    <Caption
      tone={tone}
      role={tone === "danger" ? "alert" : undefined}
      className={`block ${tone === "danger" ? "" : "border-y border-border-default py-4"}`}
    >
      {content}
    </Caption>
  );
}
