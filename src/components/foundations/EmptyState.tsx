import type { ReactNode } from "react";
import { CardTitle, Muted } from "./Typography";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-xl border border-dashed border-border-strong bg-elevated px-6 py-10 text-center">
      <div className="mx-auto max-w-sm space-y-2">
        <CardTitle>{title}</CardTitle>
        <Muted>{description}</Muted>
      </div>

      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
