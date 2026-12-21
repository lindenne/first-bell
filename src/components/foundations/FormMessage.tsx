import type { ReactNode } from "react";
import { Notice } from "./Notice";
import { InsetPanel } from "./Surface";
import { Body } from "./Typography";

interface FormMessageProps {
  tone: "error" | "success";
  children: ReactNode;
  className?: string;
}

export function FormMessage({
  tone,
  children,
  className,
}: FormMessageProps) {
  if (tone === "error") {
    return <Notice tone="danger">{children}</Notice>;
  }

  return (
    <InsetPanel className={className}>
      <Body className="text-xs">{children}</Body>
    </InsetPanel>
  );
}
