"use client";

import { useState } from "react";
import {
  AnswerChoices,
  Button,
  Caption,
  Copy,
  Dialog,
  DialogContent,
  EditorialTitle,
  Notice,
  TextButton,
  Textarea,
} from "@/components/foundations";
import { formatCountdown } from "@/features/exams/countdown";
import type {
  StudentExamAttempt,
  StudentExamQuestionView,
  StudentExamRunnerData,
} from "@/features/exams/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { ExamLocked } from "./ExamLocked";
import { QuestionMap } from "./QuestionMap";
import { useExamSession } from "./use-exam-session";

interface ExamSessionProps {
  data: StudentExamRunnerData;
  attempt: StudentExamAttempt;
}

const LOW_TIME_MS = 5 * 60 * 1000;
const CHOICE_SAVE_DELAY_MS = 500;
const ESSAY_SAVE_DELAY_MS = 1400;
const MAX_ESSAY_LENGTH = 4000;

export function ExamSession({ data, attempt }: ExamSessionProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.exams.student;
  const session = useExamSession(data, attempt);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [openDialog, setOpenDialog] = useState<"map" | "submit" | null>(null);

  const question = data.questions[currentIndex];

  if (session.isLocked || !question) {
    return <ExamLocked remainingMs={session.remainingMs} />;
  }

  const answered = data.questions.map(isAnswered);
  const missingCount = answered.filter((hasAnswer) => !hasAnswer).length;
  const isLastQuestion = currentIndex === data.questions.length - 1;
  const answer = session.answers[question.id];

  function isAnswered(item: StudentExamQuestionView): boolean {
    const draft = session.answers[item.id];

    return item.type === "multiple_choice"
      ? Boolean(draft?.selectedOption)
      : Boolean(draft?.essayText.trim());
  }

  function goToQuestion(questionIndex: number) {
    setOpenDialog(null);
    setCurrentIndex(questionIndex);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  const questionMap = (
    <QuestionMap
      answered={answered}
      currentIndex={currentIndex}
      onSelect={goToQuestion}
    />
  );

  return (
    <div data-focus-mode className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-border-default bg-canvas">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4 px-5 py-2 sm:px-8">
          <div className="min-w-0">
            <h1 className="truncate">
              <Caption tone="primary" emphasis>
                {data.title}
              </Caption>
            </h1>

            <Caption
              tone={session.syncState === "offline" ? "danger" : "secondary"}
              className="block"
            >
              {copy.syncStates[session.syncState]}
            </Caption>
          </div>

          <EditorialTitle
            as="p"
            tone={session.remainingMs < LOW_TIME_MS ? "danger" : "primary"}
            className="shrink-0"
          >
            {formatCountdown(session.remainingMs)}
          </EditorialTitle>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 content-start gap-x-16 gap-y-8 px-5 py-8 sm:px-8 sm:py-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div
          className="min-w-0 space-y-6"
          onCopy={(event) => event.preventDefault()}
          onCut={(event) => event.preventDefault()}
          onContextMenu={(event) => event.preventDefault()}
        >
          <Caption className="block">
            {fillCopy(copy.questionOf, {
              number: currentIndex + 1,
              total: data.questions.length,
              points: question.points,
            })}
          </Caption>

          <Copy
            tone="primary"
            className="select-none whitespace-pre-wrap wrap-break-word text-lg"
          >
            {question.prompt}
          </Copy>

          {question.type === "multiple_choice" ? (
            <div className="select-none">
              <AnswerChoices
                key={question.id}
                name={question.id}
                label={question.prompt}
                options={question.options.map((option) => ({
                  value: option.letter,
                  label: option.text,
                }))}
                value={answer?.selectedOption ?? null}
                onChange={(selectedOption) =>
                  session.updateAnswer(
                    question.id,
                    { selectedOption },
                    CHOICE_SAVE_DELAY_MS,
                  )
                }
              />
            </div>
          ) : (
            <Textarea
              key={question.id}
              rows={8}
              maxLength={MAX_ESSAY_LENGTH}
              aria-label={question.prompt}
              value={answer?.essayText ?? ""}
              onChange={(event) =>
                session.updateAnswer(
                  question.id,
                  { essayText: event.target.value },
                  ESSAY_SAVE_DELAY_MS,
                )
              }
              placeholder={dictionary.exams.essayPlaceholder}
            />
          )}

          {session.errorMessage ? (
            <Notice tone="danger">{session.errorMessage}</Notice>
          ) : null}
        </div>

        <aside className="hidden space-y-8 lg:block">
          {questionMap}

          <Button
            variant="secondary"
            fullWidth
            disabled={session.isPending}
            onClick={() => setOpenDialog("submit")}
          >
            {copy.submit}
          </Button>
        </aside>
      </div>

      <footer className="sticky bottom-0 z-10 border-t border-border-default bg-canvas">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <Button
            variant="secondary"
            disabled={currentIndex === 0}
            onClick={() => goToQuestion(currentIndex - 1)}
          >
            {copy.previousQuestion}
          </Button>

          <div className="lg:hidden">
            <TextButton onClick={() => setOpenDialog("map")}>
              {copy.allQuestions}
            </TextButton>
          </div>

          {isLastQuestion ? (
            <Button
              disabled={session.isPending}
              onClick={() => setOpenDialog("submit")}
            >
              {session.isPending ? dictionary.common.loading : copy.submit}
            </Button>
          ) : (
            <Button onClick={() => goToQuestion(currentIndex + 1)}>
              {copy.nextQuestion}
            </Button>
          )}
        </div>
      </footer>

      <Dialog
        open={openDialog === "map" && !session.isLeaveAsked}
        onOpenChange={() => setOpenDialog(null)}
      >
        <DialogContent
          title={copy.allQuestions}
          closeLabel={dictionary.common.close}
        >
          <div className="space-y-6">
            {questionMap}

            <Button
              variant="secondary"
              fullWidth
              disabled={session.isPending}
              onClick={() => setOpenDialog("submit")}
            >
              {copy.submit}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={openDialog === "submit" && !session.isLeaveAsked}
        onOpenChange={() => setOpenDialog(null)}
      >
        <DialogContent
          title={copy.submitQuestion}
          closeLabel={dictionary.common.close}
        >
          <div className="space-y-6">
            <Copy>{copy.submitFinal}</Copy>

            {missingCount > 0 ? (
              <Notice tone="danger">
                {fillCopy(copy.missingAnswers, { count: missingCount })}
              </Notice>
            ) : null}

            <div className="flex flex-col gap-3 sm:flex-row-reverse">
              <Button
                disabled={session.isPending}
                onClick={() => {
                  setOpenDialog(null);
                  void session.submitExam();
                }}
              >
                {copy.submit}
              </Button>

              <Button variant="secondary" onClick={() => setOpenDialog(null)}>
                {copy.keepWorking}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={session.isLeaveAsked} onOpenChange={session.stayInExam}>
        <DialogContent
          title={copy.leaveTitle}
          closeLabel={dictionary.common.close}
        >
          <div className="space-y-6">
            <Copy>{copy.leaveBody}</Copy>

            <div className="flex flex-col gap-3 sm:flex-row-reverse">
              <Button onClick={session.stayInExam}>{copy.keepWorking}</Button>

              <Button variant="danger" onClick={session.leaveExam}>
                {copy.leave}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
