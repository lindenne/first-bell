import type { ReactNode } from "react";
import { Copy, Headline } from "./Editorial";
import { TextLink } from "./Link";

interface PageHeaderProps {
  title: string;
  meta?: ReactNode;
  parentHref?: string;
  parentLabel?: string;
  children?: ReactNode;
}

/** Opens an app page: where it sits, what it is, and its main actions. */
export function PageHeader({
  title,
  meta,
  parentHref,
  parentLabel,
  children,
}: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-6">
      <div className="min-w-0 max-w-3xl space-y-2">
        {parentHref && parentLabel ? (
          <div className="pb-2 text-ink-secondary">
            <TextLink href={parentHref}>{parentLabel}</TextLink>
          </div>
        ) : null}

        <Headline as="h1" className="wrap-break-word">
          {title}
        </Headline>

        {meta ? <Copy>{meta}</Copy> : null}
      </div>

      {children ? (
        <div className="flex flex-wrap items-center gap-3">{children}</div>
      ) : null}
    </header>
  );
}
