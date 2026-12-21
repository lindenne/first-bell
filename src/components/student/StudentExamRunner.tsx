"use client";

import {
  CheckCircle2,
  Clock,
  Lock,
  ShieldAlert,
  WifiOff,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  BackLink,
  Badge,
  Body,
  Button,
  Card,
  CardTitle,
  Dialog,
  DialogClose,
  DialogContent,
  Divider,
  FormMessage,
  InsetPanel,
  Mono,
  Muted,
  PageContainer,
  PageTitle,
  SectionTitle,
  Textarea,
} from "@/components/foundations";
import {
  startStudentExamAction,
  submitStudentExamAction,
} from "@/features/exams/actions";
import type {
  ExamOptionLetter,
  StudentExamRunnerData,
} from "@/features/exams/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";

interface StudentExamRunnerProps {
  data: StudentExamRunnerData;
}

interface AnswerDraft {
  selectedOption: ExamOptionLetter | null;
  essayText: string;
}

type SyncState = "saved" | "saving" | "offline";

const LOCK_POLL_INTERVAL_MS = 4_000;

function formatCountdown(remainingMs: number): string {
  const clampedSec = Math.max(0, Math.floor(remainingMs / 1000));
  const hours = Math.floor(clampedSec / 3600);
  const minutes = Math.floor((clampedSec % 3600) / 60);
  const seconds = clampedSec % 60;

  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function StudentExamRunner({ data }: StudentExamRunnerProps) {
  const router = useRouter();
  const { locale, dictionary } = useLocale();
  const copy = dictionary.exams;

  const attempt = data.attempt;
  const draftStorageKey = attempt
    ? `school_si_exam_draft:${attempt.attemptId}`
    : null;

  const [answers, setAnswers] = useState<Record<string, AnswerDraft>>(() => {
    const initialMap: Record<string, AnswerDraft> = {};
    for (const question of data.questions) {
      const saved = data.savedAnswers[question.id];
      initialMap[question.id] = {
        selectedOption: saved?.selectedOption ?? null,
        essayText: saved?.essayText ?? "",
      };
    }

    return initialMap;
  });

  const [currentIndex, setCurrentIndex] = useState(0);
  const [syncState, setSyncState] = useState<SyncState>("saved");
  const [isLockedLocal, setIsLockedLocal] = useState(
    Boolean(attempt?.isLocked && !attempt.submittedAt),
  );
  const [lockReasonLocal, setLockReasonLocal] = useState<string | null>(
    attempt?.lastViolationReason ?? null,
  );
  const [violationCountLocal, setViolationCountLocal] = useState(
    attempt?.violationCount ?? 0,
  );
  const [remainingMs, setRemainingMs] = useState<number>(() => {
    if (!attempt || attempt.submittedAt) {
      return 0;
    }

    return Math.max(
      0,
      new Date(attempt.expiresAt).getTime() -
        new Date(data.serverNowIso).getTime(),
    );
  });

  const [isConfirmSubmitOpen, setIsConfirmSubmitOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const dirtyIdsRef = useRef<Set<string>>(new Set());
  const answersRef = useRef(answers);
  const saveTimerRef = useRef<number | null>(null);
  const lockTriggerCooldownRef = useRef(0);
  const enteredFullscreenRef = useRef(false);
  const autoSubmittedRef = useRef(false);
  const serverSkewRef = useRef(0);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // Recover any unsynced local draft saved during a Wi-Fi drop.
  useEffect(() => {
    if (!draftStorageKey || !attempt || attempt.submittedAt || isLockedLocal) {
      return;
    }

    try {
      const rawDraft = window.localStorage.getItem(draftStorageKey);
      if (!rawDraft) {
        return;
      }

      const parsed = JSON.parse(rawDraft) as Record<string, AnswerDraft>;
      setAnswers((current) => {
        const merged = { ...current };
        for (const [questionId, localDraft] of Object.entries(parsed)) {
          if (merged[questionId]) {
            merged[questionId] = localDraft;
            dirtyIdsRef.current.add(questionId);
          }
        }

        return merged;
      });
    } catch {
      return;
    }
  }, [draftStorageKey, attempt, isLockedLocal]);

  const flushPendingAnswers = useCallback(async (): Promise<boolean> => {
    if (!attempt || attempt.submittedAt || isLockedLocal) {
      return true;
    }

    const idsToFlush = Array.from(dirtyIdsRef.current);
    if (idsToFlush.length === 0) {
      return true;
    }

    setSyncState("saving");

    const payload = idsToFlush.map((questionId) => ({
      questionId,
      selectedOption: answersRef.current[questionId]?.selectedOption ?? null,
      essayText: answersRef.current[questionId]?.essayText ?? "",
    }));

    try {
      const response = await fetch(`/api/exams/${data.examId}/answers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: payload }),
      });

      if (response.status === 423) {
        setIsLockedLocal(true);

        return false;
      }

      if (!response.ok) {
        setSyncState("offline");

        return false;
      }

      for (const flushedId of idsToFlush) {
        dirtyIdsRef.current.delete(flushedId);
      }

      if (draftStorageKey && dirtyIdsRef.current.size === 0) {
        window.localStorage.removeItem(draftStorageKey);
      }

      setSyncState("saved");

      return true;
    } catch {
      setSyncState("offline");

      return false;
    }
  }, [attempt, isLockedLocal, data.examId, draftStorageKey]);

  const scheduleAutosave = useCallback(
    (delayMs: number) => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }

      saveTimerRef.current = window.setTimeout(() => {
        void flushPendingAnswers();
      }, delayMs);
    },
    [flushPendingAnswers],
  );

  // Retry buffered offline answers automatically when Wi-Fi reconnects.
  useEffect(() => {
    if (!attempt || attempt.submittedAt || isLockedLocal) {
      return;
    }

    function handleOnline() {
      void flushPendingAnswers();
    }

    window.addEventListener("online", handleOnline);
    const retryInterval = window.setInterval(() => {
      if (dirtyIdsRef.current.size > 0) {
        void flushPendingAnswers();
      }
    }, 10_000);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.clearInterval(retryInterval);
    };
  }, [attempt, isLockedLocal, flushPendingAnswers]);

  const handleFinalSubmit = useCallback(async () => {
    setIsConfirmSubmitOpen(false);
    setErrorMessage(null);
    await flushPendingAnswers();

    startTransition(async () => {
      const result = await submitStudentExamAction(data.examId);
      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to submit exam.");

        return;
      }

      if (draftStorageKey) {
        window.localStorage.removeItem(draftStorageKey);
      }

      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => undefined);
      }

      router.refresh();
    });
  }, [flushPendingAnswers, data.examId, draftStorageKey, router]);

  // Server-synchronized countdown timer with jittered auto-submit at 00:00.
  useEffect(() => {
    if (!attempt || attempt.submittedAt) {
      return;
    }

    serverSkewRef.current =
      new Date(data.serverNowIso).getTime() - Date.now();
    const expiresMs = new Date(attempt.expiresAt).getTime();

    const timerId = window.setInterval(() => {
      const estimatedServerNow = Date.now() + serverSkewRef.current;
      const nextRemaining = Math.max(0, expiresMs - estimatedServerNow);
      setRemainingMs(nextRemaining);

      if (nextRemaining <= 0 && !autoSubmittedRef.current && !isLockedLocal) {
        autoSubmittedRef.current = true;
        // Spread auto-submit requests across a 0 to 3 second window to avoid stampedes.
        const jitterMs = Math.floor(Math.random() * 3000);
        window.setTimeout(() => {
          void handleFinalSubmit();
        }, jitterMs);
      }
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [attempt, data.serverNowIso, isLockedLocal, handleFinalSubmit]);

  // Immediately lock the student's exam on tab switch, app switch, window blur, or fullscreen exit.
  useEffect(() => {
    if (!attempt || attempt.submittedAt || isLockedLocal) {
      return;
    }

    if (document.fullscreenElement) {
      enteredFullscreenRef.current = true;
    }

    let armed = false;
    const armTimer = window.setTimeout(() => {
      armed = true;
    }, 1200);

    function triggerImmediateLock(reason: string) {
      if (!armed) {
        return;
      }

      const now = Date.now();
      if (now - lockTriggerCooldownRef.current < 1500) {
        return;
      }

      lockTriggerCooldownRef.current = now;
      setIsLockedLocal(true);
      setLockReasonLocal(reason);
      setViolationCountLocal((count) => count + 1);

      void fetch(`/api/exams/${data.examId}/violation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
        keepalive: true,
      }).catch(() => undefined);
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        triggerImmediateLock("Switched browser tab or app");
      }
    }

    function handleWindowBlur() {
      triggerImmediateLock("Left exam window");
    }

    function handleFullscreenChange() {
      if (document.fullscreenElement) {
        enteredFullscreenRef.current = true;
      } else if (enteredFullscreenRef.current) {
        triggerImmediateLock("Exited fullscreen mode");
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);
    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      window.clearTimeout(armTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, [attempt, isLockedLocal, data.examId]);

  // While locked, poll the server so the screen automatically resumes once the teacher unlocks it.
  useEffect(() => {
    if (!attempt || attempt.submittedAt || !isLockedLocal) {
      return;
    }

    const pollId = window.setInterval(async () => {
      try {
        const response = await fetch(`/api/exams/${data.examId}/status`, {
          cache: "no-store",
        });
        if (!response.ok) {
          return;
        }

        const payload = (await response.json()) as {
          isLocked: boolean;
          submitted: boolean;
        };

        if (!payload.isLocked || payload.submitted) {
          setIsLockedLocal(false);
          router.refresh();
        }
      } catch {
        return;
      }
    }, LOCK_POLL_INTERVAL_MS);

    return () => window.clearInterval(pollId);
  }, [attempt, isLockedLocal, data.examId, router]);

  function handleStartExam() {
    setErrorMessage(null);

    if (document.documentElement.requestFullscreen) {
      void document.documentElement
        .requestFullscreen()
        .then(() => {
          enteredFullscreenRef.current = true;
        })
        .catch(() => undefined);
    }

    startTransition(async () => {
      const result = await startStudentExamAction(data.examId);
      if (!result.ok) {
        setErrorMessage(result.error ?? "Unable to start exam.");

        return;
      }

      router.refresh();
    });
  }

  function updateAnswerDraft(
    questionId: string,
    patch: Partial<AnswerDraft>,
    debounceMs: number,
  ) {
    setAnswers((current) => {
      const nextDraft: AnswerDraft = {
        selectedOption:
          patch.selectedOption !== undefined
            ? patch.selectedOption
            : (current[questionId]?.selectedOption ?? null),
        essayText:
          patch.essayText !== undefined
            ? patch.essayText
            : (current[questionId]?.essayText ?? ""),
      };

      const nextMap = { ...current, [questionId]: nextDraft };
      if (draftStorageKey) {
        try {
          window.localStorage.setItem(draftStorageKey, JSON.stringify(nextMap));
        } catch {
          // Ignore storage quota errors cleanly.
        }
      }

      return nextMap;
    });

    dirtyIdsRef.current.add(questionId);
    scheduleAutosave(debounceMs);
  }

  // 1. SUBMITTED STATE
  if (attempt?.submittedAt) {
    return (
      <PageContainer className="space-y-6">
        <BackLink href={`/student/subjects/${data.classSubjectId}`}>
          {copy.backToSubject}
        </BackLink>

        <Card className="space-y-4">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-accent-green" />
            <PageTitle>{copy.submittedTitle}</PageTitle>
          </div>

          <Muted>
            {data.title} · {data.subjectName}
          </Muted>

          <Divider />

          {attempt.gradingStatus === "pending_review" ? (
            <InsetPanel>
              <Body>{copy.submittedPendingEssay}</Body>
            </InsetPanel>
          ) : attempt.score !== null ? (
            <InsetPanel className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <Muted size="sm">{copy.yourScoreLabel}</Muted>
                <PageTitle>{attempt.score} / 100</PageTitle>
              </div>

              {attempt.earnedPoints !== null && attempt.maxPoints !== null ? (
                <Badge tone="green" mono>
                  {attempt.earnedPoints} / {attempt.maxPoints} {copy.pointsUnit}
                </Badge>
              ) : null}
            </InsetPanel>
          ) : (
            <InsetPanel>
              <Body>{copy.submittedScoreHidden}</Body>
            </InsetPanel>
          )}
        </Card>
      </PageContainer>
    );
  }

  // 2. LOCKED STATE
  if (attempt && isLockedLocal) {
    return (
      <PageContainer className="space-y-6">
        <Card className="space-y-4 border-accent-danger">
          <div className="flex items-center gap-2.5 text-accent-danger">
            <Lock className="h-5 w-5" />
            <PageTitle>{copy.lockedTitle}</PageTitle>
          </div>

          <Body>{copy.lockedDescription}</Body>

          <InsetPanel className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="danger" mono>
                {violationCountLocal} {copy.violationsCountLabel}
              </Badge>

              {lockReasonLocal ? (
                <Muted size="sm">
                  {copy.lockedReasonLabel}: {lockReasonLocal}
                </Muted>
              ) : null}
            </div>

            <Muted size="sm">{copy.lockedWaitingHint}</Muted>
          </InsetPanel>
        </Card>
      </PageContainer>
    );
  }

  // 3. PRE-START LOBBY
  if (!attempt) {
    const serverNowMs = new Date(data.serverNowIso).getTime();
    const isBeforeStart =
      data.startsAt !== null && serverNowMs < new Date(data.startsAt).getTime();
    const isAfterEnd =
      data.endsAt !== null && serverNowMs > new Date(data.endsAt).getTime();

    return (
      <PageContainer className="space-y-6">
        <BackLink href={`/student/subjects/${data.classSubjectId}`}>
          {copy.backToSubject}
        </BackLink>

        <Card className="space-y-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Mono>
                {data.className} · {data.subjectCode}
              </Mono>

              <Badge tone="blue" mono>
                {data.durationMinutes} {copy.minutesUnit}
              </Badge>

              <Badge tone="neutral" mono>
                {data.questionCount} {copy.questionsCountLabel}
              </Badge>
            </div>

            <PageTitle>{data.title}</PageTitle>

            {data.description ? <Body>{data.description}</Body> : null}

            {data.startsAt || data.endsAt ? (
              <Muted size="sm">
                {data.startsAt
                  ? `${copy.startsAtLabel}: ${formatShortDateTime(data.startsAt, locale)}`
                  : ""}
                {data.startsAt && data.endsAt ? " · " : ""}
                {data.endsAt
                  ? `${copy.endsAtLabel}: ${formatShortDateTime(data.endsAt, locale)}`
                  : ""}
              </Muted>
            ) : null}
          </div>

          <InsetPanel className="space-y-2.5">
            <div className="flex items-center gap-2 text-accent-danger">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <CardTitle size="sm">{copy.strictRulesHeading}</CardTitle>
            </div>

            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <Body size="sm">{copy.strictRuleOne}</Body>
              </li>
              <li>
                <Body size="sm">{copy.strictRuleTwo}</Body>
              </li>
              <li>
                <Body size="sm">{copy.strictRuleThree}</Body>
              </li>
            </ul>
          </InsetPanel>

          {errorMessage ? (
            <FormMessage tone="error">{errorMessage}</FormMessage>
          ) : null}

          {isBeforeStart ? (
            <FormMessage tone="error">{copy.examNotOpenYet}</FormMessage>
          ) : isAfterEnd ? (
            <FormMessage tone="error">{copy.examWindowClosed}</FormMessage>
          ) : (
            <Button
              variant="accent"
              size="lg"
              fullWidth
              disabled={isPending || data.questionCount === 0}
              onClick={handleStartExam}
            >
              {isPending ? dictionary.common.loading : copy.startExamAction}
            </Button>
          )}
        </Card>
      </PageContainer>
    );
  }

  // 4. ACTIVE EXAM RUNNER
  const activeQuestion = data.questions[currentIndex];
  const answeredCount = data.questions.filter((question) => {
    const draft = answers[question.id];
    if (!draft) {
      return false;
    }

    return question.type === "multiple_choice"
      ? Boolean(draft.selectedOption)
      : draft.essayText.trim().length > 0;
  }).length;
  const unansweredCount = data.questions.length - answeredCount;
  const isLowTime = remainingMs > 0 && remainingMs < 5 * 60 * 1000;

  return (
    <PageContainer className="space-y-5">
      <Card className="sticky top-16 z-10 flex flex-wrap items-center justify-between gap-3 py-3.5">
        <div className="min-w-0">
          <Mono>
            {data.className} · {data.subjectCode}
          </Mono>
          <CardTitle size="sm" className="truncate">
            {data.title}
          </CardTitle>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {syncState === "offline" ? (
            <Badge tone="orange">
              <WifiOff className="h-3 w-3" />
              {copy.offlineStatus}
            </Badge>
          ) : syncState === "saving" ? (
            <Badge tone="blue">{copy.savingStatus}</Badge>
          ) : (
            <Badge tone="green">{copy.savedStatus}</Badge>
          )}

          <Badge tone={isLowTime ? "danger" : "orange"} mono>
            <Clock className="h-3 w-3" />
            {formatCountdown(remainingMs)}
          </Badge>
        </div>
      </Card>

      {errorMessage ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card
          className="space-y-4 lg:col-span-2"
          onCopy={(event) => event.preventDefault()}
          onCut={(event) => event.preventDefault()}
          onContextMenu={(event) => event.preventDefault()}
        >
          {activeQuestion ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge tone="neutral" mono>
                    #{currentIndex + 1} / {data.questions.length}
                  </Badge>

                  <Badge
                    tone={
                      activeQuestion.type === "multiple_choice"
                        ? "blue"
                        : "orange"
                    }
                  >
                    {activeQuestion.type === "multiple_choice"
                      ? copy.typeMultipleChoice
                      : copy.typeEssay}
                  </Badge>
                </div>

                <Mono>
                  {activeQuestion.points} {copy.pointsUnit}
                </Mono>
              </div>

              <Body className="select-none whitespace-pre-wrap font-medium">
                {activeQuestion.prompt}
              </Body>

              {activeQuestion.type === "multiple_choice" ? (
                <div className="space-y-2.5 select-none">
                  {activeQuestion.options.map((optionItem, optionIdx) => {
                    const displayLabel = ["A", "B", "C", "D"][optionIdx] ?? optionItem.letter;
                    const isSelected =
                      answers[activeQuestion.id]?.selectedOption ===
                      optionItem.letter;

                    return (
                      <Button
                        key={optionItem.letter}
                        fullWidth
                        variant={isSelected ? "accent" : "secondary"}
                        onClick={() =>
                          updateAnswerDraft(
                            activeQuestion.id,
                            { selectedOption: optionItem.letter },
                            500,
                          )
                        }
                        className="h-auto justify-start py-3 text-left"
                      >
                        <Mono inheritColor emphasis>
                          {displayLabel}.
                        </Mono>
                        <span className="whitespace-normal text-left">
                          {optionItem.text}
                        </span>
                      </Button>
                    );
                  })}
                </div>
              ) : (
                <Textarea
                  rows={5}
                  maxLength={4000}
                  value={answers[activeQuestion.id]?.essayText ?? ""}
                  onChange={(event) =>
                    updateAnswerDraft(
                      activeQuestion.id,
                      { essayText: event.target.value },
                      1400,
                    )
                  }
                  placeholder={copy.essayPlaceholder}
                />
              )}

              <Divider />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={currentIndex === 0}
                  onClick={() =>
                    setCurrentIndex((index) => Math.max(0, index - 1))
                  }
                >
                  {dictionary.common.previous}
                </Button>

                <div className="flex items-center gap-2">
                  {currentIndex < data.questions.length - 1 ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setCurrentIndex((index) =>
                          Math.min(data.questions.length - 1, index + 1),
                        )
                      }
                    >
                      {dictionary.common.next}
                    </Button>
                  ) : null}

                  <Button
                    size="sm"
                    variant="accent"
                    disabled={isPending}
                    onClick={() => setIsConfirmSubmitOpen(true)}
                  >
                    {copy.submitExamAction}
                  </Button>
                </div>
              </div>
            </>
          ) : null}
        </Card>

        <Card className="h-fit space-y-3">
          <div className="flex items-center justify-between gap-2">
            <SectionTitle size="sm">{copy.questionMapTitle}</SectionTitle>
            <Mono>
              {answeredCount}/{data.questions.length}
            </Mono>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {data.questions.map((question, index) => {
              const draft = answers[question.id];
              const isAnswered =
                question.type === "multiple_choice"
                  ? Boolean(draft?.selectedOption)
                  : Boolean(draft?.essayText?.trim().length);
              const isCurrent = index === currentIndex;

              return (
                <Button
                  key={question.id}
                  size="sm"
                  variant={
                    isCurrent
                      ? "primary"
                      : isAnswered
                        ? "accent"
                        : "secondary"
                  }
                  onClick={() => setCurrentIndex(index)}
                  className="px-0"
                >
                  {index + 1}
                </Button>
              );
            })}
          </div>
        </Card>
      </div>

      <Dialog open={isConfirmSubmitOpen} onOpenChange={setIsConfirmSubmitOpen}>
        <DialogContent
          title={copy.confirmSubmitTitle}
          description={copy.confirmSubmitDescription}
          closeLabel={dictionary.common.close}
        >
          <div className="space-y-4">
            {unansweredCount > 0 ? (
              <FormMessage tone="error">
                {copy.unansweredWarning} ({unansweredCount})
              </FormMessage>
            ) : null}

            <div className="flex justify-end gap-2">
              <DialogClose asChild>
                <Button size="sm" variant="secondary">
                  {dictionary.common.cancel}
                </Button>
              </DialogClose>

              <Button
                size="sm"
                variant="accent"
                disabled={isPending}
                onClick={() => void handleFinalSubmit()}
              >
                {isPending ? dictionary.common.loading : copy.submitExamAction}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
