import { createHash } from "node:crypto";
import type { ExamOptionLetter } from "@/features/exams/types";

// Use a deterministic hash per item so shuffling stays identical across page reloads.
export function deterministicShuffle<ItemType>(
  items: ItemType[],
  seed: string,
  getKey: (item: ItemType) => string,
): ItemType[] {
  return [...items].sort((firstItem, secondItem) => {
    const firstHash = createHash("sha256")
      .update(`${seed}:${getKey(firstItem)}`)
      .digest("hex");
    const secondHash = createHash("sha256")
      .update(`${seed}:${getKey(secondItem)}`)
      .digest("hex");

    return firstHash.localeCompare(secondHash);
  });
}

export function computePercentageScore(
  earnedPoints: number,
  maxPoints: number,
): number {
  if (maxPoints <= 0) {
    return 0;
  }

  return Math.min(100, Math.max(0, Math.round((earnedPoints / maxPoints) * 100)));
}

export function getShuffledOptionsForQuestion(
  question: {
    id: string;
    optionA: string | null;
    optionB: string | null;
    optionC: string | null;
    optionD: string | null;
  },
  attemptSeed: string,
): Array<{ letter: ExamOptionLetter; text: string }> {
  const rawOptions: Array<{ letter: ExamOptionLetter; text: string }> = [
    { letter: "A", text: question.optionA ?? "" },
    { letter: "B", text: question.optionB ?? "" },
    { letter: "C", text: question.optionC ?? "" },
    { letter: "D", text: question.optionD ?? "" },
  ];
  const baseOptions = rawOptions.filter(
    (optionItem) => optionItem.text.length > 0,
  );

  return deterministicShuffle(
    baseOptions,
    `${attemptSeed}:${question.id}`,
    (optionItem) => optionItem.letter,
  );
}
