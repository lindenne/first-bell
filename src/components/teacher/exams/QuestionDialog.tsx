"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import {
  Button,
  ChoiceGroup,
  Dialog,
  DialogClose,
  DialogContent,
  FormField,
  Input,
  Label,
  Notice,
  Textarea,
} from "@/components/foundations";
import { saveExamQuestionAction } from "@/features/exams/actions";
import { EXAM_OPTION_LETTERS } from "@/features/exams/exam-results";
import type {
  ExamOptionLetter,
  ExamQuestionType,
  TeacherExamQuestionItem,
} from "@/features/exams/types";
import { useLocale } from "@/lib/i18n/context";

interface QuestionDialogProps {
  examId: string;
  question: TeacherExamQuestionItem | null;
  onSaved: () => Promise<void>;
  onClose: () => void;
}

const DEFAULT_POINTS = 10;

export function QuestionDialog({
  examId,
  question,
  onSaved,
  onClose,
}: QuestionDialogProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.exams;

  const [questionType, setQuestionType] = useState<ExamQuestionType>(
    question?.type ?? "multiple_choice",
  );
  const [prompt, setPrompt] = useState(question?.prompt ?? "");
  const [options, setOptions] = useState<Record<ExamOptionLetter, string>>({
    A: question?.optionA ?? "",
    B: question?.optionB ?? "",
    C: question?.optionC ?? "",
    D: question?.optionD ?? "",
  });
  const [correctOption, setCorrectOption] = useState<ExamOptionLetter>(
    question?.correctOption ?? "A",
  );
  const [pointsText, setPointsText] = useState(
    String(question?.points ?? DEFAULT_POINTS),
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isMultipleChoice = questionType === "multiple_choice";

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await saveExamQuestionAction({
        examId,
        questionId: question?.id,
        type: questionType,
        prompt,
        optionA: options.A,
        optionB: options.B,
        optionC: options.C,
        optionD: options.D,
        correctOption: isMultipleChoice ? correctOption : null,
        points: Number(pointsText),
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? dictionary.common.actionFailed);

        return;
      }

      onClose();
      await onSaved();
    });
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent
        size="lg"
        title={question ? copy.editQuestionTitle : copy.addQuestionButton}
        closeLabel={dictionary.common.close}
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <ChoiceGroup
            name="question-type"
            label={copy.questionTypeLabel}
            options={[
              { value: "multiple_choice", label: copy.typeMultipleChoice },
              { value: "essay", label: copy.typeEssay },
            ]}
            value={questionType}
            onChange={setQuestionType}
          />

          <FormField id="question-prompt" label={copy.promptLabel}>
            <Textarea
              id="question-prompt"
              rows={3}
              required
              maxLength={3000}
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder={copy.promptPlaceholder}
            />
          </FormField>

          {isMultipleChoice ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                {EXAM_OPTION_LETTERS.map((letter) => (
                  <FormField
                    key={letter}
                    id={`question-option-${letter}`}
                    label={`${copy.optionLabel} ${letter}`}
                  >
                    <Input
                      id={`question-option-${letter}`}
                      required
                      maxLength={600}
                      value={options[letter]}
                      onChange={(event) =>
                        setOptions((current) => ({
                          ...current,
                          [letter]: event.target.value,
                        }))
                      }
                    />
                  </FormField>
                ))}
              </div>

              <div className="space-y-1.5">
                <Label className="block">{copy.correctOptionLabel}</Label>

                <ChoiceGroup
                  name="question-correct"
                  label={copy.correctOptionLabel}
                  options={EXAM_OPTION_LETTERS.map((letter) => ({
                    value: letter,
                    label: letter,
                    emphasis: "strong",
                  }))}
                  value={correctOption}
                  onChange={setCorrectOption}
                  className="sm:max-w-64"
                />
              </div>
            </>
          ) : null}

          <FormField id="question-points" label={copy.pointsLabel}>
            <Input
              id="question-points"
              type="number"
              min={1}
              max={100}
              required
              value={pointsText}
              onChange={(event) => setPointsText(event.target.value)}
              className="sm:max-w-32"
            />
          </FormField>

          {errorMessage ? <Notice tone="danger">{errorMessage}</Notice> : null}

          <div className="flex justify-end gap-3">
            <DialogClose asChild>
              <Button variant="secondary">{dictionary.common.cancel}</Button>
            </DialogClose>

            <Button type="submit" disabled={isPending}>
              {isPending ? dictionary.common.loading : dictionary.common.save}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
