import { Caption, RowLink } from "@/components/foundations";

interface WorkRowProps {
  href: string;
  title: string;
  detail?: string;
  state: string;
  stateDetail?: string;
  tone?: "primary" | "secondary" | "danger";
}

/** One piece of work: what it is on the left, where it stands on the right. */
export function WorkRow({
  href,
  title,
  detail,
  state,
  stateDetail,
  tone = "primary",
}: WorkRowProps) {
  return (
    <li>
      <RowLink href={href}>
        <span className="min-w-0 flex-1">
          <Caption
            tone="primary"
            emphasis
            className="line-clamp-2 wrap-break-word"
          >
            {title}
          </Caption>

          {detail ? <Caption className="block">{detail}</Caption> : null}
        </span>

        <span className="max-w-32 shrink-0 text-right">
          <Caption
            tone={tone}
            emphasis={tone !== "secondary"}
            className="block"
          >
            {state}
          </Caption>

          {stateDetail ? (
            <Caption className="block">{stateDetail}</Caption>
          ) : null}
        </span>
      </RowLink>
    </li>
  );
}
