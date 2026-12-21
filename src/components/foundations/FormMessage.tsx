import type { ReactNode } from "react";
import { Caption } from "./Editorial";
import { Notice } from "./Notice";

interface FormMessageProps {
  tone: "error" | "success";
  children: ReactNode;
  className?: string;
}

export function FormMessage({
  tone,
  children,
  className = "",
}: FormMessageProps) {
  if (tone === "error") {
    return <Notice tone="danger">{children}</Notice>;
  }

  return (
    <Caption
      tone="primary"
      className={`block rounded-lg border border-border-default bg-elevated p-3 sm:p-4 ${className}`}
    >
      {children}
    </Caption>
  );
}
