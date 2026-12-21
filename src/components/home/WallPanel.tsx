import type { ReactNode } from "react";
import { Copy, Headline } from "@/components/foundations";
import { RosterWall } from "@/components/wall/RosterWall";

interface WallPanelProps {
  /** How far along the current thing is, from 0 to 1. Null hides the line. */
  progress?: number | null;
  children: ReactNode;
}

/** The school wall with the one thing that matters now written on it. */
export function WallPanel({ progress = null, children }: WallPanelProps) {
  return (
    <section className="relative isolate flex min-h-64 flex-col justify-end overflow-hidden rounded-md bg-brand-shade p-6 text-brand-on-navy sm:min-h-80 sm:p-8 lg:min-h-96">
      <RosterWall sizes="(min-width: 1024px) 60vw, 140vw" />

      <div className="absolute inset-x-0 bottom-0 -z-10 h-4/5 bg-linear-to-t from-brand-shade/90 to-transparent" />

      {children}

      {progress !== null ? (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1 origin-left bg-brand-on-navy/80 transition-transform duration-1000"
          style={{ transform: `scaleX(${progress})` }}
        />
      ) : null}
    </section>
  );
}

interface PanelTextProps {
  title: string;
  lead?: string;
  detail?: string | null;
  children?: ReactNode;
}

export function PanelText({ title, lead, detail, children }: PanelTextProps) {
  return (
    <div className="hero-enter space-y-1.5">
      {lead ? <Copy tone="onNavy">{lead}</Copy> : null}

      <Headline tone="onNavy" className="wrap-break-word">
        {title}
      </Headline>

      {detail ? <Copy tone="onNavy">{detail}</Copy> : null}

      {children}
    </div>
  );
}
