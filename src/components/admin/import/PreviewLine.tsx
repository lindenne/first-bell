import { Caption } from "@/components/foundations";

interface PreviewLineProps {
  line: string;
  title: string;
  subtitle?: string;
  outcome: string;
  isProblem: boolean;
}

/** One pasted row: where it was, what it is, and what will happen to it. */
export function PreviewLine({
  line,
  title,
  subtitle,
  outcome,
  isProblem,
}: PreviewLineProps) {
  return (
    <li className="grid gap-x-6 gap-y-0.5 py-3.5 sm:grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1.3fr)]">
      <Caption>{line}</Caption>

      <span className="min-w-0">
        <Caption tone="primary" emphasis className="block wrap-break-word">
          {title}
        </Caption>

        {subtitle ? (
          <Caption className="block wrap-break-word">{subtitle}</Caption>
        ) : null}
      </span>

      <Caption
        tone={isProblem ? "danger" : "secondary"}
        className="min-w-0 wrap-break-word"
      >
        {outcome}
      </Caption>
    </li>
  );
}
