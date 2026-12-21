"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import {
  Button,
  Caption,
  Copy,
  Dialog,
  DialogContent,
  FormField,
  Input,
  Notice,
} from "@/components/foundations";
import { gradeExamEssaysAction } from "@/features/exams/actions";
import { getOptionText } from "@/features/exams/exam-results";
import type {
  ExamOptionLetter,
  TeacherExamAnswerReviewItem,
  TeacherExamAttemptRow,
  TeacherExamQuestionItem,
} from "@/features/exams/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface ReviewAnswersDialogProps {
  attempt: TeacherExamAttemptRow;
  questions: TeacherExamQuestionItem[];
  onSaved: () => Promise<void>;
  onClose: () => void;
}

interface EssayDraft {
  points: string;
  feedback: string;
}

export function ReviewAnswersDialog({
  attempt,
  questions,
  onSaved,
  onClose,
}: ReviewAnswersDialogProps) {
  const { dictionary } = useLocale();
  const examCopy = dictionary.exams;
  const copy = examCopy.teacher;
  const essays = attempt.answers.filter((answer) => answer.type === "essay");

  // Read once on opening, so a background refresh cannot wipe unsaved points.
  const [drafts, setDrafts] = useState<Record<string, EssayDraft>>(() =>
    Object.fromEntries(
      essays.map((essay) => [
        essay.questionId,
        {
          points: essay.awardedPoints?.toString() ?? "",
          feedback: essay.teacherFeedback ?? "",
        },
      ]),
    ),
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function updateDraft(questionId: string, change: Partial<EssayDraft>) {
    setDrafts((current) => ({
      ...current,
      [questionId]: { ...current[questionId], ...change },
    }));
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const { attemptId } = attempt;

    if (!attemptId) {
      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      const result = await gradeExamEssaysAction({
        attemptId,
        grades: essays.map((essay) => ({
          questionId: essay.questionId,
          awardedPoints: Number(drafts[essay.questionId].points),
          teacherFeedback: drafts[essay.questionId].feedback,
        })),
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? dictionary.common.actionFailed);

        return;
      }

      onClose();
      await onSaved();
    });
  }

  function describeOption(
    questionId: string,
    letter: ExamOptionLetter | null,
  ): string {
    if (!letter) {
      return copy.noAnswer;
    }

    const question = questions.find((item) => item.id === questionId);

    return `${letter}. ${getOptionText(question, letter)}`;
  }

  function renderChoice(answer: TeacherExamAnswerReviewItem) {
    const isCorrect =
      answer.selectedOption !== null &&
      answer.selectedOption === answer.correctOption;

    return (
      <div>
        <Caption tone={isCorrect ? "primary" : "danger"} className="block">
          {answer.selectedOption
            ? fillCopy(copy.answeredWith, {
                answer: describeOption(answer.questionId, answer.selectedOption),
              })
            : copy.noAnswer}
        </Caption>

        {!isCorrect ? (
          <Caption className="block">
            {fillCopy(copy.correctAnswer, {
              answer: describeOption(answer.questionId, answer.correctOption),
            })}
          </Caption>
        ) : null}
      </div>
    );
  }

  function renderEssay(answer: TeacherExamAnswerReviewItem) {
    const draft = drafts[answer.questionId];

    return (
      <div className="space-y-4">
        <Copy className="whitespace-pre-wrap wrap-break-word">
          {answer.essayText?.trim() || examCopy.emptyAnswerLabel}
        </Copy>

        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <FormField
            id={`points-${answer.questionId}`}
            label={`${examCopy.pointsLabel} (0–${answer.maxPoints})`}
          >
            <Input
              id={`points-${answer.questionId}`}
              type="number"
              min={0}
              max={answer.maxPoints}
              required
              value={draft.points}
              onChange={(event) =>
                updateDraft(answer.questionId, { points: event.target.value })
              }
            />
          </FormField>

          <FormField
            id={`feedback-${answer.questionId}`}
            label={examCopy.feedbackLabel}
          >
            <Input
              id={`feedback-${answer.questionId}`}
              value={draft.feedback}
              onChange={(event) =>
                updateDraft(answer.questionId, { feedback: event.target.value })
              }
            />
          </FormField>
        </div>
      </div>
    );
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent
        size="lg"
        title={attempt.studentName}
        description={
          attempt.score === null ? undefined : `${attempt.score} / 100`
        }
        closeLabel={dictionary.common.close}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <ol className="divide-y divide-border-default border-y border-border-default">
            {attempt.answers.map((answer, index) => (
              <li key={answer.questionId} className="space-y-3 py-5">
                <div className="flex justify-between gap-4">
                  <Caption>
                    {fillCopy(copy.questionNumber, { number: index + 1 })}
                  </Caption>

                  {answer.awardedPoints !== null ? (
                    <Caption>
                      {answer.awardedPoints} / {answer.maxPoints}
                    </Caption>
                  ) : null}
                </div>

                <Copy
                  tone="primary"
                  emphasis
                  className="whitespace-pre-wrap wrap-break-word"
                >
                  {answer.prompt}
                </Copy>

                {answer.type === "essay"
                  ? renderEssay(answer)
                  : renderChoice(answer)}
              </li>
            ))}
          </ol>

          {errorMessage ? <Notice tone="danger">{errorMessage}</Notice> : null}

          {essays.length > 0 ? (
            <div className="flex justify-end">
              <Button type="submit" disabled={isPending}>
                {isPending
                  ? dictionary.common.loading
                  : dictionary.teacher.gradeAction}
              </Button>
            </div>
          ) : null}
        </form>
      </DialogContent>
    </Dialog>
  );
}
