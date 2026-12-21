import type { GradedScore } from "./types";

/** A score as a share of its maximum, from 0 to 100. Null when not graded. */
export function getScorePercent({
  score,
  maxScore,
}: GradedScore): number | null {
  return score === null || maxScore <= 0 ? null : (score / maxScore) * 100;
}

/**
 * The one way this app averages scores. Every graded piece of work weighs the
 * same, whether it was out of 10 or out of 100.
 */
export function getAveragePercent(scores: GradedScore[]): number | null {
  const percents = scores
    .map(getScorePercent)
    .filter((percent) => percent !== null);

  return percents.length > 0
    ? percents.reduce((sum, percent) => sum + percent, 0) / percents.length
    : null;
}
