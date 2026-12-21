"use client";

import { Button, Caption } from "@/components/foundations";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface QuestionMapProps {
  answered: boolean[];
  currentIndex: number;
  onSelect: (questionIndex: number) => void;
}

/** Every question by number. Filled in means answered. */
export function QuestionMap({
  answered,
  currentIndex,
  onSelect,
}: QuestionMapProps) {
  const copy = useLocale().dictionary.exams.student;

  return (
    <div className="space-y-4">
      <Caption className="block">
        {fillCopy(copy.answeredCount, {
          count: answered.filter(Boolean).length,
          total: answered.length,
        })}
      </Caption>

      <div className="grid grid-cols-5 gap-3">
        {answered.map((isAnswered, questionIndex) => (
          <Button
            key={questionIndex}
            variant={isAnswered ? "primary" : "secondary"}
            aria-label={`${fillCopy(copy.questionNumber, {
              number: questionIndex + 1,
            })}, ${isAnswered ? copy.answered : copy.notAnswered}`}
            aria-current={questionIndex === currentIndex ? "step" : undefined}
            onClick={() => onSelect(questionIndex)}
            className="px-0! tabular-nums aria-[current]:outline-2 aria-[current]:outline-offset-2 aria-[current]:outline-ink-primary"
          >
            {questionIndex + 1}
          </Button>
        ))}
      </div>
    </div>
  );
}
