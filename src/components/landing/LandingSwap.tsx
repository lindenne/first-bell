import { Caption } from "@/components/foundations";

interface LandingSwapProps {
  first: string;
  second: string;
}

/** Fades between two states to show a status changing. */
export function LandingSwap({ first, second }: LandingSwapProps) {
  return (
    <span className="grid shrink-0 justify-items-end">
      <Caption className="swap-first">{first}</Caption>

      <Caption tone="primary" emphasis className="swap-second">
        {second}
      </Caption>
    </span>
  );
}
