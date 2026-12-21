"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { submitStudentExamAction } from "@/features/exams/actions";
import type {
  ExamOptionLetter,
  StudentExamAttempt,
  StudentExamRunnerData,
} from "@/features/exams/types";
import { useLocale } from "@/lib/i18n/context";

export interface AnswerDraft {
  selectedOption: ExamOptionLetter | null;
  essayText: string;
}

export type SyncState = "saved" | "saving" | "offline";

type AnswerMap = Record<string, AnswerDraft>;

type SaveResult = "saved" | "refused" | "unreachable";

const EMPTY_ANSWER: AnswerDraft = { selectedOption: null, essayText: "" };
const LOCK_POLL_INTERVAL_MS = 4_000;
const SAVE_RETRY_INTERVAL_MS = 10_000;
const AUTO_SUBMIT_RETRY_MS = 8_000;
const AUTO_SUBMIT_SPREAD_MS = 3_000;
const LOCK_ARM_DELAY_MS = 1_200;
const LOCK_COOLDOWN_MS = 1_500;

function getTimeLeft(expiresAt: string, serverNowMs: number): number {
  return Math.max(0, new Date(expiresAt).getTime() - serverNowMs);
}

async function checkServer(
  examId: string,
): Promise<"ready" | "locked" | "unreachable"> {
  try {
    const response = await fetch(`/api/exams/${examId}/status`, {
      cache: "no-store",
    });

    if (!response.ok) {
      return response.status < 500 ? "ready" : "unreachable";
    }

    const payload = (await response.json()) as { isLocked: boolean };

    return payload.isLocked ? "locked" : "ready";
  } catch {
    return "unreachable";
  }
}

/**
 * Everything a running exam does by itself: saving answers, surviving a lost
 * connection, counting down, handing in on time and locking.
 */
export function useExamSession(
  data: StudentExamRunnerData,
  attempt: StudentExamAttempt,
) {
  const router = useRouter();
  const copy = useLocale().dictionary.exams.student;
  const draftStorageKey = `school_si_exam_draft:${attempt.attemptId}`;

  const [answers, setAnswers] = useState<AnswerMap>(() =>
    Object.fromEntries(
      data.questions.map((question) => [
        question.id,
        data.savedAnswers[question.id] ?? EMPTY_ANSWER,
      ]),
    ),
  );
  const [syncState, setSyncState] = useState<SyncState>("saved");
  const [isLocked, setIsLocked] = useState(attempt.isLocked);
  const [isLeaveAsked, setIsLeaveAsked] = useState(false);
  const [remainingMs, setRemainingMs] = useState(() =>
    getTimeLeft(attempt.expiresAt, new Date(data.serverNowIso).getTime()),
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const answersRef = useRef(answers);
  const dirtyIdsRef = useRef<Set<string>>(new Set());
  const saveQueueRef = useRef<Promise<unknown>>(Promise.resolve());
  const saveTimerRef = useRef<number | null>(null);
  const lockCooldownRef = useRef(0);
  const enteredFullscreenRef = useRef(false);
  const nextAutoSubmitRef = useRef(0);
  const serverClockRef = useRef({ serverNowIso: "", skewMs: 0 });

  // Recover any unsynced local draft saved during a Wi-Fi drop.
  useEffect(() => {
    if (isLocked) {
      return;
    }

    try {
      const rawDraft = window.localStorage.getItem(draftStorageKey);
      if (!rawDraft) {
        return;
      }

      const parsed = JSON.parse(rawDraft) as AnswerMap;
      const merged = { ...answersRef.current };

      for (const [questionId, localDraft] of Object.entries(parsed)) {
        if (merged[questionId]) {
          merged[questionId] = localDraft;
          dirtyIdsRef.current.add(questionId);
        }
      }

      answersRef.current = merged;
      setAnswers(merged);
    } catch {
      return;
    }
  }, [draftStorageKey, isLocked]);

  const saveDirtyAnswers = useCallback(async (): Promise<SaveResult> => {
    const sentDrafts = Array.from(dirtyIdsRef.current).map(
      (questionId) =>
        [questionId, answersRef.current[questionId] ?? EMPTY_ANSWER] as const,
    );

    if (sentDrafts.length === 0) {
      return "saved";
    }

    setSyncState("saving");

    try {
      const response = await fetch(`/api/exams/${data.examId}/answers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: sentDrafts.map(([questionId, draft]) => ({
            questionId,
            ...draft,
          })),
        }),
      });

      if (response.status === 423) {
        setIsLocked(true);

        return "refused";
      }

      if (!response.ok) {
        setSyncState("offline");

        return response.status < 500 ? "refused" : "unreachable";
      }

      // An answer changed while it was being sent still has to go out again.
      for (const [questionId, sentDraft] of sentDrafts) {
        if (answersRef.current[questionId] === sentDraft) {
          dirtyIdsRef.current.delete(questionId);
        }
      }

      if (dirtyIdsRef.current.size === 0) {
        window.localStorage.removeItem(draftStorageKey);
      }

      setSyncState("saved");

      return "saved";
    } catch {
      setSyncState("offline");

      return "unreachable";
    }
  }, [data.examId, draftStorageKey]);

  // One save at a time, so an older answer never lands after a newer one.
  const flushAnswers = useCallback((): Promise<SaveResult> => {
    const nextSave = saveQueueRef.current.then(saveDirtyAnswers);
    saveQueueRef.current = nextSave;

    return nextSave;
  }, [saveDirtyAnswers]);

  // Retry buffered offline answers automatically when Wi-Fi reconnects.
  useEffect(() => {
    if (isLocked) {
      return;
    }

    function retrySave() {
      if (dirtyIdsRef.current.size > 0) {
        void flushAnswers();
      }
    }

    window.addEventListener("online", retrySave);
    const retryInterval = window.setInterval(retrySave, SAVE_RETRY_INTERVAL_MS);

    return () => {
      window.removeEventListener("online", retrySave);
      window.clearInterval(retryInterval);
    };
  }, [isLocked, flushAnswers]);

  const submitExam = useCallback(async () => {
    // Handing in now would leave out answers that only exist on this device, and
    // an action sent without a connection waits in silence instead of failing.
    const saveResult = await flushAnswers();
    const serverState =
      saveResult === "unreachable" ? saveResult : await checkServer(data.examId);

    if (serverState === "unreachable") {
      setErrorMessage(copy.submitOffline);

      return;
    }

    // A reload locks the exam, and the page can load just before that arrives.
    if (serverState === "locked") {
      setIsLocked(true);

      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      try {
        const result = await submitStudentExamAction(data.examId);

        if (!result.ok) {
          setErrorMessage(result.error ?? copy.submitOffline);

          return;
        }
      } catch {
        setErrorMessage(copy.submitOffline);

        return;
      }

      window.localStorage.removeItem(draftStorageKey);

      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => undefined);
      }

      router.refresh();
    });
  }, [flushAnswers, copy, data.examId, draftStorageKey, router]);

  // Server-synchronized countdown that hands the exam in at 00:00.
  useEffect(() => {
    // Measured once per page load, because the server time in it does not move.
    if (serverClockRef.current.serverNowIso !== data.serverNowIso) {
      serverClockRef.current = {
        serverNowIso: data.serverNowIso,
        skewMs: new Date(data.serverNowIso).getTime() - Date.now(),
      };
    }

    const timerId = window.setInterval(() => {
      const nowMs = Date.now();
      const nextRemaining = getTimeLeft(
        attempt.expiresAt,
        nowMs + serverClockRef.current.skewMs,
      );
      setRemainingMs(nextRemaining);

      if (
        nextRemaining <= 0 &&
        !isLocked &&
        nowMs >= nextAutoSubmitRef.current
      ) {
        // Keeps trying, in case the connection is down at the last second.
        nextAutoSubmitRef.current = nowMs + AUTO_SUBMIT_RETRY_MS;
        // Spread the requests of a whole class so they do not arrive at once.
        window.setTimeout(
          () => void submitExam(),
          Math.floor(Math.random() * AUTO_SUBMIT_SPREAD_MS),
        );
      }
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [attempt.expiresAt, data.serverNowIso, isLocked, submitExam]);

  const lockExam = useCallback(
    (reason: string) => {
      const nowMs = Date.now();

      if (nowMs - lockCooldownRef.current < LOCK_COOLDOWN_MS) {
        return;
      }

      lockCooldownRef.current = nowMs;
      setIsLeaveAsked(false);
      setIsLocked(true);

      void fetch(`/api/exams/${data.examId}/violation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
        keepalive: true,
      }).catch(() => undefined);
    },
    [data.examId],
  );

  // Lock at once on a tab switch, app switch, window blur or fullscreen exit.
  useEffect(() => {
    if (isLocked) {
      return;
    }

    if (document.fullscreenElement) {
      enteredFullscreenRef.current = true;
    }

    let isArmed = false;
    const armTimer = window.setTimeout(() => {
      isArmed = true;
    }, LOCK_ARM_DELAY_MS);

    function lockWhenArmed(reason: string) {
      if (isArmed) {
        lockExam(reason);
      }
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        lockWhenArmed("Switched browser tab or app");
      }
    }

    function handleWindowBlur() {
      lockWhenArmed("Left exam window");
    }

    function handleFullscreenChange() {
      if (document.fullscreenElement) {
        enteredFullscreenRef.current = true;
      } else if (enteredFullscreenRef.current) {
        // On a phone this is what the Back button does first, often by mistake.
        if (window.matchMedia("(pointer: coarse)").matches) {
          setIsLeaveAsked(true);
        } else {
          lockWhenArmed("Exited fullscreen mode");
        }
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
  }, [isLocked, lockExam]);

  // Back lands on a copy of this page first, which leaves room for a warning.
  useEffect(() => {
    if (isLocked) {
      return;
    }

    const examPath = window.location.pathname;

    function addBackStep() {
      if (!window.history.state?.isExamBackStep) {
        window.history.pushState(
          { ...window.history.state, isExamBackStep: true },
          "",
          window.location.href,
        );
      }
    }

    function handleHistoryMove() {
      if (window.location.pathname !== examPath) {
        lockExam("Left exam page");
      } else if (!window.history.state?.isExamBackStep) {
        addBackStep();
        setIsLeaveAsked(true);
      }
    }

    addBackStep();
    window.addEventListener("popstate", handleHistoryMove);

    return () => window.removeEventListener("popstate", handleHistoryMove);
  }, [isLocked, lockExam]);

  // Ask the server while locked, so the exam resumes once the teacher unlocks it.
  useEffect(() => {
    if (!isLocked) {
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
          setIsLocked(false);
          router.refresh();
        }
      } catch {
        return;
      }
    }, LOCK_POLL_INTERVAL_MS);

    return () => window.clearInterval(pollId);
  }, [isLocked, data.examId, router]);

  function updateAnswer(
    questionId: string,
    change: Partial<AnswerDraft>,
    saveDelayMs: number,
  ) {
    const nextAnswers = {
      ...answersRef.current,
      [questionId]: {
        ...(answersRef.current[questionId] ?? EMPTY_ANSWER),
        ...change,
      },
    };

    answersRef.current = nextAnswers;
    dirtyIdsRef.current.add(questionId);
    setAnswers(nextAnswers);

    try {
      window.localStorage.setItem(draftStorageKey, JSON.stringify(nextAnswers));
    } catch {
      // A full storage only costs the local copy. The server still gets it.
    }

    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = window.setTimeout(
      () => void flushAnswers(),
      saveDelayMs,
    );
  }

  function stayInExam() {
    setIsLeaveAsked(false);

    if (enteredFullscreenRef.current && !document.fullscreenElement) {
      void document.documentElement.requestFullscreen().catch(() => undefined);
    }
  }

  function leaveExam() {
    lockExam("Left exam page");

    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    }

    router.push("/student/tasks?tab=exams");
  }

  return {
    answers,
    syncState,
    isLocked,
    isLeaveAsked,
    remainingMs,
    errorMessage,
    isPending,
    updateAnswer,
    submitExam,
    stayInExam,
    leaveExam,
  };
}
