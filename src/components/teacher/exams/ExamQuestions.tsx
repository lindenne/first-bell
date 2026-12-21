"use client";

import { useState, useTransition } from "react";
import {
  Button,
  Caption,
  ConfirmButton,
  Copy,
  Notice,
  TextButton,
} from "@/components/foundations";
import { deleteExamQuestionAction } from "@/features/exams/actions";
import {
  EXAM_OPTION_LETTERS,
  getOptionText,
} from "@/features/exams/exam-results";
import type { TeacherExamQuestionItem } from "@/features/exams/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { QuestionDialog } from "./QuestionDialog";

interface ExamQuestionsProps {
  examId: string;
  questions: TeacherExamQuestionItem[];
  onChanged: () => Promise<void>;
}

export function ExamQuestions({
  examId,
  questions,
  onChanged,
}: ExamQuestionsProps) {
  const { dictionary } = useLocale();
  const examCopy = dictionary.exams;
  const copy = examCopy.teacher;
  const [openQuestion, setOpenQuestion] = useState<
    TeacherExamQuestionItem | "new" | null
  >(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleDelete(questionId: string) {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await deleteExamQuestionAction(examId, questionId);

      if (!result.ok) {
        setErrorMessage(result.error ?? dictionary.common.actionFailed);

        return;
      }

      await onChanged();
    });
  }

  return (
    <div className="space-y-6">
      <Button variant="secondary" onClick={() => setOpenQuestion("new")}>
        {examCopy.addQuestionButton}
      </Button>

      {errorMessage ? <Notice tone="danger">{errorMessage}</Notice> : null}

      {questions.length === 0 ? (
        <Notice>{examCopy.noQuestionsDescription}</Notice>
      ) : (
        <ol className="divide-y divide-border-default border-y border-border-default">
          {questions.map((question, index) => (
            <li
              key={question.id}
              className="grid grid-cols-1 gap-x-12 gap-y-3 py-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,4fr)]"
            >
              <div>
                <Caption tone="primary" emphasis className="block">
                  {fillCopy(copy.questionNumber, { number: index + 1 })}
                </Caption>

                <Caption className="block">
                  {question.points === 1
                    ? copy.onePoint
                    : fillCopy(copy.points, { count: question.points })}
                </Caption>
              </div>

              <div className="max-w-3xl space-y-4">
                <Copy
                  tone="primary"
                  className="whitespace-pre-wrap wrap-break-word"
                >
                  {question.prompt}
                </Copy>

                {question.type === "multiple_choice" ? (
                  <ul className="space-y-1.5">
                    {EXAM_OPTION_LETTERS.map((letter) => {
                      const isCorrect = letter === question.correctOption;

                      return (
                        <li key={letter} className="flex gap-3">
                          <Caption
                            tone={isCorrect ? "primary" : "secondary"}
                            emphasis={isCorrect}
                            className="wrap-break-word"
                          >
                            {letter}. {getOptionText(question, letter)}
                          </Caption>

                          {isCorrect ? (
                            <Caption className="shrink-0">
                              {copy.correct}
                            </Caption>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <Caption className="block">{examCopy.typeEssay}</Caption>
                )}

                <div className="flex flex-wrap items-center gap-6">
                  <TextButton
                    disabled={isPending}
                    onClick={() => setOpenQuestion(question)}
                  >
                    {dictionary.teacher.editPost}
                  </TextButton>

                  <ConfirmButton
                    label={dictionary.teacher.deletePost}
                    question={copy.deleteQuestionAsk}
                    confirmLabel={dictionary.teacher.deletePost}
                    cancelLabel={dictionary.common.cancel}
                    disabled={isPending}
                    onConfirm={() => handleDelete(question.id)}
                  />
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}

      {openQuestion ? (
        <QuestionDialog
          examId={examId}
          question={openQuestion === "new" ? null : openQuestion}
          onSaved={onChanged}
          onClose={() => setOpenQuestion(null)}
        />
      ) : null}
    </div>
  );
}
