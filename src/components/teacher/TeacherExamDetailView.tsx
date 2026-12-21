"use client";

import {
  CheckCircle2,
  Download,
  LockOpen,
  Pencil,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useState,
  useTransition,
  type SubmitEvent,
} from "react";
import {
  BackLink,
  Badge,
  Body,
  Button,
  Card,
  CardTitle,
  Checkbox,
  DataTable,
  Dialog,
  DialogClose,
  DialogContent,
  Divider,
  EmptyState,
  FilterPills,
  FormField,
  FormMessage,
  Input,
  InsetPanel,
  Mono,
  Muted,
  PageTitle,
  Select,
  TableBody,
  TableCell,
  TableEmptyRow,
  TableHead,
  TableHeaderCell,
  TablePagination,
  TableRow,
  TableToolbar,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from "@/components/foundations";
import {
  deleteExamAction,
  deleteExamQuestionAction,
  forceSubmitExamAttemptAction,
  gradeExamEssaysAction,
  saveExamQuestionAction,
  unlockExamAttemptAction,
  updateExamAction,
} from "@/features/exams/actions";
import type {
  ExamOptionLetter,
  ExamQuestionType,
  TeacherExamAttemptRow,
  TeacherExamDetail,
  TeacherExamQuestionItem,
} from "@/features/exams/types";
import { formatShortDateTime } from "@/lib/date";
import { buildExamFileName, buildExamResultsCsv } from "@/lib/exam-csv";
import { useLocale } from "@/lib/i18n/context";

interface TeacherExamDetailViewProps {
  initialDetail: TeacherExamDetail;
}

type AttemptFilter =
  | "all"
  | "locked"
  | "pending_review"
  | "in_progress"
  | "graded"
  | "not_started";

const MONITOR_POLL_MS = 8_000;
const ATTEMPTS_PAGE_SIZE = 10;

function formatDateTimeInput(isoString: string | null): string {
  if (!isoString) {
    return "";
  }

  const parsed = new Date(isoString);
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  const hours = String(parsed.getHours()).padStart(2, "0");
  const minutes = String(parsed.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function TeacherExamDetailView({
  initialDetail,
}: TeacherExamDetailViewProps) {
  const router = useRouter();
  const { locale, dictionary } = useLocale();
  const copy = dictionary.exams;
  const teacherCopy = dictionary.teacher;

  const [detail, setDetail] = useState<TeacherExamDetail>(initialDetail);
  const [attemptFilter, setAttemptFilter] = useState<AttemptFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [isQuestionOpen, setIsQuestionOpen] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(
    null,
  );
  const [qType, setQType] = useState<ExamQuestionType>("multiple_choice");
  const [qPrompt, setQPrompt] = useState("");
  const [qOptionA, setQOptionA] = useState("");
  const [qOptionB, setQOptionB] = useState("");
  const [qOptionC, setQOptionC] = useState("");
  const [qOptionD, setQOptionD] = useState("");
  const [qCorrect, setQCorrect] = useState<ExamOptionLetter>("A");
  const [qPoints, setQPoints] = useState("10");

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [editTitle, setEditTitle] = useState(initialDetail.title);
  const [editDescription, setEditDescription] = useState(
    initialDetail.description,
  );
  const [editDuration, setEditDuration] = useState(
    String(initialDetail.durationMinutes),
  );
  const [editStartsAt, setEditStartsAt] = useState(
    formatDateTimeInput(initialDetail.startsAt),
  );
  const [editEndsAt, setEditEndsAt] = useState(
    formatDateTimeInput(initialDetail.endsAt),
  );
  const [editShuffle, setEditShuffle] = useState(
    initialDetail.shuffleQuestions,
  );
  const [editShowScore, setEditShowScore] = useState(
    initialDetail.showScoreImmediately,
  );

  const [reviewRow, setReviewRow] = useState<TeacherExamAttemptRow | null>(
    null,
  );
  const [essayDrafts, setEssayDrafts] = useState<
    Record<string, { points: string; feedback: string }>
  >({});

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const refreshMonitor = useCallback(async () => {
    try {
      const response = await fetch(`/api/exams/${detail.examId}/monitor`, {
        cache: "no-store",
      });
      if (!response.ok) {
        return;
      }

      const fresh = (await response.json()) as TeacherExamDetail;
      setDetail(fresh);
    } catch {
      return;
    }
  }, [detail.examId]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshMonitor();
      }
    }, MONITOR_POLL_MS);

    return () => window.clearInterval(intervalId);
  }, [refreshMonitor]);

  function openNewQuestionDialog() {
    setEditingQuestionId(null);
    setQType("multiple_choice");
    setQPrompt("");
    setQOptionA("");
    setQOptionB("");
    setQOptionC("");
    setQOptionD("");
    setQCorrect("A");
    setQPoints("10");
    setErrorMessage(null);
    setIsQuestionOpen(true);
  }

  function openEditQuestionDialog(question: TeacherExamQuestionItem) {
    setEditingQuestionId(question.id);
    setQType(question.type);
    setQPrompt(question.prompt);
    setQOptionA(question.optionA ?? "");
    setQOptionB(question.optionB ?? "");
    setQOptionC(question.optionC ?? "");
    setQOptionD(question.optionD ?? "");
    setQCorrect(question.correctOption ?? "A");
    setQPoints(String(question.points));
    setErrorMessage(null);
    setIsQuestionOpen(true);
  }

  function handleSaveQuestion(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await saveExamQuestionAction({
        examId: detail.examId,
        questionId: editingQuestionId ?? undefined,
        type: qType,
        prompt: qPrompt,
        optionA: qOptionA,
        optionB: qOptionB,
        optionC: qOptionC,
        optionD: qOptionD,
        correctOption: qType === "multiple_choice" ? qCorrect : null,
        points: Number(qPoints) || 10,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to save question.");

        return;
      }

      setIsQuestionOpen(false);
      await refreshMonitor();
    });
  }

  function handleDeleteQuestion(questionId: string) {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await deleteExamQuestionAction(detail.examId, questionId);
      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to delete question.");

        return;
      }

      await refreshMonitor();
    });
  }

  function handleTogglePublish() {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await updateExamAction({
        examId: detail.examId,
        title: detail.title,
        description: detail.description,
        durationMinutes: detail.durationMinutes,
        startsAt: detail.startsAt ?? undefined,
        endsAt: detail.endsAt ?? undefined,
        shuffleQuestions: detail.shuffleQuestions,
        showScoreImmediately: detail.showScoreImmediately,
        isPublished: !detail.isPublished,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to update publish status.");

        return;
      }

      await refreshMonitor();
    });
  }

  function handleSaveSettings(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await updateExamAction({
        examId: detail.examId,
        title: editTitle,
        description: editDescription,
        durationMinutes: Number(editDuration) || 45,
        startsAt: editStartsAt || undefined,
        endsAt: editEndsAt || undefined,
        shuffleQuestions: editShuffle,
        showScoreImmediately: editShowScore,
        isPublished: detail.isPublished,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to update exam settings.");

        return;
      }

      setIsSettingsOpen(false);
      await refreshMonitor();
    });
  }

  function handleDeleteExam() {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await deleteExamAction(detail.examId);
      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to delete exam.");

        return;
      }

      router.push(`/teacher/classes/${detail.classSubjectId}`);
    });
  }

  function handleUnlockAttempt(attemptId: string) {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await unlockExamAttemptAction(attemptId);
      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to unlock attempt.");

        return;
      }

      await refreshMonitor();
    });
  }

  function handleForceSubmit(attemptId: string) {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await forceSubmitExamAttemptAction(attemptId);
      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to force submit attempt.");

        return;
      }

      await refreshMonitor();
    });
  }

  function openReviewDialog(row: TeacherExamAttemptRow) {
    const nextDrafts: Record<string, { points: string; feedback: string }> = {};
    for (const answerItem of row.answers) {
      if (answerItem.type === "essay") {
        nextDrafts[answerItem.questionId] = {
          points:
            answerItem.awardedPoints !== null
              ? String(answerItem.awardedPoints)
              : "",
          feedback: answerItem.teacherFeedback ?? "",
        };
      }
    }

    setEssayDrafts(nextDrafts);
    setReviewRow(row);
    setErrorMessage(null);
  }

  function handleSaveEssayGrades(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reviewRow?.attemptId) {
      return;
    }

    const essayGrades = reviewRow.answers
      .filter((answerItem) => answerItem.type === "essay")
      .map((answerItem) => ({
        questionId: answerItem.questionId,
        awardedPoints: Number(essayDrafts[answerItem.questionId]?.points) || 0,
        teacherFeedback: essayDrafts[answerItem.questionId]?.feedback ?? "",
      }));

    if (essayGrades.length === 0) {
      setReviewRow(null);

      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      const result = await gradeExamEssaysAction({
        attemptId: reviewRow.attemptId!,
        grades: essayGrades,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to save essay grades.");

        return;
      }

      setReviewRow(null);
      await refreshMonitor();
    });
  }

  const statusLabels: Record<TeacherExamAttemptRow["status"], string> = {
    not_started: copy.statusNotStarted,
    in_progress: copy.statusInProgress,
    locked: copy.statusLocked,
    pending_review: copy.statusPendingReview,
    graded: copy.statusGraded,
  };

  function handleExportCsv() {
    const csvContent = buildExamResultsCsv({
      attempts: detail.attempts,
      headers: {
        nis: "NIS",
        studentName: teacherCopy.studentColumn,
        status: teacherCopy.statusColumn,
        violations: copy.violationsColumn,
        score: teacherCopy.scoreColumn,
        submittedAt: dictionary.student.submitted,
      },
      statusLabels,
    });

    const csvBlob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const downloadUrl = URL.createObjectURL(csvBlob);
    const downloadLink = document.createElement("a");
    downloadLink.href = downloadUrl;
    downloadLink.download = buildExamFileName(detail.className, detail.title);
    document.body.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();
    URL.revokeObjectURL(downloadUrl);
  }

  const lockedCount = detail.attempts.filter(
    (row) => row.status === "locked",
  ).length;
  const pendingReviewCount = detail.attempts.filter(
    (row) => row.status === "pending_review",
  ).length;
  const submittedCount = detail.attempts.filter(
    (row) => row.status === "graded" || row.status === "pending_review",
  ).length;
  const gradedRows = detail.attempts.filter((row) => row.score !== null);
  const averageScore =
    gradedRows.length > 0
      ? gradedRows.reduce((sum, row) => sum + (row.score ?? 0), 0) /
        gradedRows.length
      : null;

  const filterOptions: Array<{ value: AttemptFilter; label: string }> = [
    {
      value: "all",
      label: `${dictionary.common.all} (${detail.attempts.length})`,
    },
    { value: "locked", label: `${copy.statusLocked} (${lockedCount})` },
    {
      value: "pending_review",
      label: `${copy.statusPendingReview} (${pendingReviewCount})`,
    },
    {
      value: "in_progress",
      label: `${copy.statusInProgress} (${detail.attempts.filter((row) => row.status === "in_progress").length})`,
    },
    {
      value: "graded",
      label: `${copy.statusGraded} (${gradedRows.length})`,
    },
  ];

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredAttempts = detail.attempts.filter((row) => {
    const matchesStatus =
      attemptFilter === "all" || row.status === attemptFilter;
    const matchesSearch =
      normalizedSearch.length === 0 ||
      row.studentName.toLowerCase().includes(normalizedSearch) ||
      row.studentUsername.toLowerCase().includes(normalizedSearch);

    return matchesStatus && matchesSearch;
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAttempts.length / ATTEMPTS_PAGE_SIZE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const visibleAttempts = filteredAttempts.slice(
    (safePage - 1) * ATTEMPTS_PAGE_SIZE,
    safePage * ATTEMPTS_PAGE_SIZE,
  );

  const questionTypeOptions: Array<{ value: ExamQuestionType; label: string }> =
    [
      { value: "multiple_choice", label: copy.typeMultipleChoice },
      { value: "essay", label: copy.typeEssay },
    ];

  return (
    <div className="space-y-6">
      <div className="space-y-3 border-b border-border-default pb-5">
        <BackLink href={`/teacher/classes/${detail.classSubjectId}`}>
          {detail.className} — {detail.subjectName}
        </BackLink>

        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Mono>
                {detail.className} · {detail.subjectCode}
              </Mono>

              <Badge tone={detail.isPublished ? "green" : "neutral"}>
                {detail.isPublished ? copy.publishedBadge : copy.draftBadge}
              </Badge>

              <Badge tone="blue" mono>
                {detail.durationMinutes} {copy.minutesUnit}
              </Badge>

              <Mono>
                {detail.questions.length} {copy.questionsCountLabel} ·{" "}
                {detail.totalPoints} {copy.pointsUnit}
              </Mono>
            </div>

            <PageTitle>{detail.title}</PageTitle>

            {detail.description ? <Muted>{detail.description}</Muted> : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={detail.isPublished ? "secondary" : "accent"}
              disabled={isPending}
              onClick={handleTogglePublish}
            >
              <Send className="h-3.5 w-3.5" />
              <span>
                {detail.isPublished ? copy.unpublishAction : copy.publishAction}
              </span>
            </Button>

            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setEditTitle(detail.title);
                setEditDescription(detail.description);
                setEditDuration(String(detail.durationMinutes));
                setEditStartsAt(formatDateTimeInput(detail.startsAt));
                setEditEndsAt(formatDateTimeInput(detail.endsAt));
                setEditShuffle(detail.shuffleQuestions);
                setEditShowScore(detail.showScoreImmediately);
                setErrorMessage(null);
                setIsSettingsOpen(true);
              }}
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>{copy.editSettingsButton}</span>
            </Button>

            <Button size="sm" variant="secondary" onClick={handleExportCsv}>
              <Download className="h-3.5 w-3.5" />
              <span>{teacherCopy.exportCsvAction}</span>
            </Button>
          </div>
        </header>
      </div>

      {errorMessage && !isQuestionOpen && !isSettingsOpen && !reviewRow ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}

      <Tabs defaultValue={detail.questions.length === 0 ? "questions" : "monitor"}>
        <TabsList>
          <TabsTrigger value="monitor">
            {copy.monitorTab} ({submittedCount}/{detail.attempts.length})
          </TabsTrigger>

          <TabsTrigger value="questions">
            {copy.questionsTab} ({detail.questions.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="monitor" className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <InsetPanel className="space-y-0.5 p-3">
              <Muted size="sm">{dictionary.student.submitted}</Muted>
              <CardTitle size="lg">
                {submittedCount} / {detail.attempts.length}
              </CardTitle>
            </InsetPanel>

            <InsetPanel className="space-y-0.5 p-3">
              <Muted size="sm">{copy.statusLocked}</Muted>
              <CardTitle size="lg">{lockedCount}</CardTitle>
            </InsetPanel>

            <InsetPanel className="space-y-0.5 p-3">
              <Muted size="sm">{copy.statusPendingReview}</Muted>
              <CardTitle size="lg">{pendingReviewCount}</CardTitle>
            </InsetPanel>

            <InsetPanel className="space-y-0.5 p-3">
              <Muted size="sm">{teacherCopy.classAverageLabel}</Muted>
              <CardTitle size="lg">
                {averageScore !== null ? averageScore.toFixed(1) : "—"}
              </CardTitle>
            </InsetPanel>
          </div>

          <Muted size="sm">{copy.liveMonitorHint}</Muted>

          <Card padded={false} className="overflow-hidden">
            <TableToolbar>
              <FilterPills
                options={filterOptions}
                value={attemptFilter}
                onChange={(nextFilter) => {
                  setAttemptFilter(nextFilter);
                  setCurrentPage(1);
                }}
              />

              <Input
                type="search"
                compact
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setCurrentPage(1);
                }}
                placeholder={teacherCopy.searchStudentPlaceholder}
                className="w-full sm:w-64"
              />
            </TableToolbar>

            <DataTable>
              <TableHead>
                <TableHeaderCell>{teacherCopy.studentColumn}</TableHeaderCell>
                <TableHeaderCell>{teacherCopy.statusColumn}</TableHeaderCell>
                <TableHeaderCell align="center">
                  {copy.violationsColumn}
                </TableHeaderCell>
                <TableHeaderCell>{teacherCopy.scoreColumn}</TableHeaderCell>
                <TableHeaderCell align="right">
                  {teacherCopy.actionColumn}
                </TableHeaderCell>
              </TableHead>

              <TableBody>
                {visibleAttempts.length === 0 ? (
                  <TableEmptyRow
                    colSpan={5}
                    message={teacherCopy.noMatchingStudents}
                  />
                ) : (
                  visibleAttempts.map((row) => (
                    <TableRow key={row.studentId}>
                      <TableCell>
                        <div className="space-y-0.5">
                          <CardTitle size="sm">{row.studentName}</CardTitle>
                          <Mono>{row.studentUsername}</Mono>
                          {row.status === "in_progress" ||
                          row.status === "locked" ? (
                            <Muted size="sm">
                              {row.answeredCount}/{detail.questions.length}{" "}
                              {copy.answeredProgressLabel}
                            </Muted>
                          ) : null}
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="space-y-1">
                          {row.status === "locked" ? (
                            <Badge tone="danger">
                              <ShieldAlert className="h-3 w-3" />
                              {copy.statusLocked}
                            </Badge>
                          ) : row.status === "pending_review" ? (
                            <Badge tone="orange">
                              {copy.statusPendingReview}
                            </Badge>
                          ) : row.status === "graded" ? (
                            <Badge tone="green">{copy.statusGraded}</Badge>
                          ) : row.status === "in_progress" ? (
                            <Badge tone="blue">{copy.statusInProgress}</Badge>
                          ) : (
                            <Badge tone="neutral">
                              {copy.statusNotStarted}
                            </Badge>
                          )}

                          {row.lastViolationReason && row.status === "locked" ? (
                            <Muted size="sm">{row.lastViolationReason}</Muted>
                          ) : row.submittedAt ? (
                            <Mono className="block">
                              {formatShortDateTime(row.submittedAt, locale)}
                            </Mono>
                          ) : null}
                        </div>
                      </TableCell>

                      <TableCell align="center">
                        {row.violationCount > 0 ? (
                          <Badge tone="danger" mono>
                            {row.violationCount} {copy.violationsCountLabel}
                          </Badge>
                        ) : (
                          <Mono>0</Mono>
                        )}
                      </TableCell>

                      <TableCell>
                        <Mono emphasis>
                          {row.score !== null ? `${row.score} / 100` : "—"}
                        </Mono>
                      </TableCell>

                      <TableCell align="right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          {row.status === "locked" && row.attemptId ? (
                            <>
                              <Button
                                size="sm"
                                variant="accent"
                                disabled={isPending}
                                onClick={() =>
                                  handleUnlockAttempt(row.attemptId!)
                                }
                              >
                                <LockOpen className="h-3.5 w-3.5" />
                                <span>{copy.unlockAction}</span>
                              </Button>

                              <Button
                                size="sm"
                                variant="danger"
                                disabled={isPending}
                                onClick={() =>
                                  handleForceSubmit(row.attemptId!)
                                }
                              >
                                {copy.forceSubmitAction}
                              </Button>
                            </>
                          ) : row.attemptId &&
                            (row.status === "pending_review" ||
                              row.status === "graded") ? (
                            <Button
                              size="sm"
                              variant={
                                row.status === "pending_review"
                                  ? "accent"
                                  : "secondary"
                              }
                              onClick={() => openReviewDialog(row)}
                            >
                              {row.status === "pending_review"
                                ? copy.gradeEssayAction
                                : copy.reviewAnswersAction}
                            </Button>
                          ) : (
                            <Muted size="sm">—</Muted>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </DataTable>

            <TablePagination
              currentPage={safePage}
              totalItems={filteredAttempts.length}
              pageSize={ATTEMPTS_PAGE_SIZE}
              previousLabel={dictionary.common.previous}
              nextLabel={dictionary.common.next}
              onPageChange={setCurrentPage}
            />
          </Card>
        </TabsContent>

        <TabsContent value="questions" className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" variant="accent" onClick={openNewQuestionDialog}>
              <Plus className="h-3.5 w-3.5" />
              <span>{copy.addQuestionButton}</span>
            </Button>
          </div>

          {detail.questions.length === 0 ? (
            <EmptyState
              title={copy.noQuestionsTitle}
              description={copy.noQuestionsDescription}
            />
          ) : (
            <div className="space-y-3">
              {detail.questions.map((question, index) => (
                <Card key={question.id} className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="neutral" mono>
                        #{index + 1}
                      </Badge>

                      <Badge
                        tone={
                          question.type === "multiple_choice"
                            ? "blue"
                            : "orange"
                        }
                      >
                        {question.type === "multiple_choice"
                          ? copy.typeMultipleChoice
                          : copy.typeEssay}
                      </Badge>

                      <Mono>
                        {question.points} {copy.pointsUnit}
                      </Mono>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={isPending}
                        onClick={() => openEditQuestionDialog(question)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>{teacherCopy.editPost}</span>
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={isPending}
                        onClick={() => handleDeleteQuestion(question.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <Body className="whitespace-pre-wrap">{question.prompt}</Body>

                  {question.type === "multiple_choice" ? (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {(["A", "B", "C", "D"] as const).map((letter) => {
                        const optionValue =
                          letter === "A"
                            ? question.optionA
                            : letter === "B"
                              ? question.optionB
                              : letter === "C"
                                ? question.optionC
                                : question.optionD;
                        const isCorrect = question.correctOption === letter;

                        return (
                          <InsetPanel
                            key={letter}
                            className="flex items-center justify-between gap-2 py-2"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <Badge
                                tone={isCorrect ? "green" : "neutral"}
                                mono
                              >
                                {letter}
                              </Badge>
                              <Body size="sm" className="truncate">
                                {optionValue}
                              </Body>
                            </div>

                            {isCorrect ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-accent-green" />
                            ) : null}
                          </InsetPanel>
                        );
                      })}
                    </div>
                  ) : null}
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Add / Edit Question Dialog */}
      <Dialog open={isQuestionOpen} onOpenChange={setIsQuestionOpen}>
        <DialogContent
          title={
            editingQuestionId ? copy.editQuestionTitle : copy.addQuestionButton
          }
          closeLabel={dictionary.common.close}
          size="lg"
        >
          <form onSubmit={handleSaveQuestion} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <FilterPills
                contained
                options={questionTypeOptions}
                value={qType}
                onChange={setQType}
              />

              <div className="w-28">
                <FormField id="question-points" label={copy.pointsLabel}>
                  <Input
                    id="question-points"
                    type="number"
                    compact
                    min={1}
                    max={100}
                    required
                    value={qPoints}
                    onChange={(event) => setQPoints(event.target.value)}
                  />
                </FormField>
              </div>
            </div>

            <FormField id="question-prompt" label={copy.promptLabel}>
              <Textarea
                id="question-prompt"
                rows={3}
                required
                maxLength={3000}
                value={qPrompt}
                onChange={(event) => setQPrompt(event.target.value)}
                placeholder={copy.promptPlaceholder}
              />
            </FormField>

            {qType === "multiple_choice" ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField id="option-a" label={`${copy.optionLabel} A`}>
                    <Input
                      id="option-a"
                      required
                      value={qOptionA}
                      onChange={(event) => setQOptionA(event.target.value)}
                    />
                  </FormField>

                  <FormField id="option-b" label={`${copy.optionLabel} B`}>
                    <Input
                      id="option-b"
                      required
                      value={qOptionB}
                      onChange={(event) => setQOptionB(event.target.value)}
                    />
                  </FormField>

                  <FormField id="option-c" label={`${copy.optionLabel} C`}>
                    <Input
                      id="option-c"
                      required
                      value={qOptionC}
                      onChange={(event) => setQOptionC(event.target.value)}
                    />
                  </FormField>

                  <FormField id="option-d" label={`${copy.optionLabel} D`}>
                    <Input
                      id="option-d"
                      required
                      value={qOptionD}
                      onChange={(event) => setQOptionD(event.target.value)}
                    />
                  </FormField>
                </div>

                <FormField
                  id="correct-option"
                  label={copy.correctOptionLabel}
                >
                  <Select
                    id="correct-option"
                    compact
                    fullWidth={false}
                    value={qCorrect}
                    onChange={(event) =>
                      setQCorrect(event.target.value as ExamOptionLetter)
                    }
                    className="w-32"
                  >
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                    <option value="D">D</option>
                  </Select>
                </FormField>
              </div>
            ) : null}

            {errorMessage ? (
              <FormMessage tone="error">{errorMessage}</FormMessage>
            ) : null}

            <div className="flex justify-end gap-2 pt-2">
              <DialogClose asChild>
                <Button variant="secondary" size="sm">
                  {dictionary.common.cancel}
                </Button>
              </DialogClose>

              <Button
                type="submit"
                variant="accent"
                size="sm"
                disabled={isPending}
              >
                {isPending ? dictionary.common.loading : dictionary.common.save}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Exam Settings Dialog */}
      <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
        <DialogContent
          title={copy.editSettingsButton}
          closeLabel={dictionary.common.close}
        >
          <form onSubmit={handleSaveSettings} className="space-y-4">
            <FormField id="edit-exam-title" label={copy.titleLabel}>
              <Input
                id="edit-exam-title"
                required
                value={editTitle}
                onChange={(event) => setEditTitle(event.target.value)}
              />
            </FormField>

            <FormField id="edit-exam-desc" label={copy.descriptionLabel}>
              <Textarea
                id="edit-exam-desc"
                rows={2}
                value={editDescription}
                onChange={(event) => setEditDescription(event.target.value)}
              />
            </FormField>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <FormField id="edit-exam-dur" label={copy.durationLabel}>
                <Input
                  id="edit-exam-dur"
                  type="number"
                  min={5}
                  max={240}
                  required
                  value={editDuration}
                  onChange={(event) => setEditDuration(event.target.value)}
                />
              </FormField>

              <FormField id="edit-exam-start" label={copy.startsAtLabel}>
                <Input
                  id="edit-exam-start"
                  type="datetime-local"
                  value={editStartsAt}
                  onChange={(event) => setEditStartsAt(event.target.value)}
                />
              </FormField>

              <FormField id="edit-exam-end" label={copy.endsAtLabel}>
                <Input
                  id="edit-exam-end"
                  type="datetime-local"
                  value={editEndsAt}
                  onChange={(event) => setEditEndsAt(event.target.value)}
                />
              </FormField>
            </div>

            <div className="space-y-2">
              <Checkbox
                id="edit-exam-shuffle"
                checked={editShuffle}
                onChange={setEditShuffle}
                label={copy.shuffleLabel}
              />

              <Checkbox
                id="edit-exam-show-score"
                checked={editShowScore}
                onChange={setEditShowScore}
                label={copy.showScoreLabel}
              />
            </div>

            {errorMessage ? (
              <FormMessage tone="error">{errorMessage}</FormMessage>
            ) : null}

            <Divider />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                type="button"
                variant="danger"
                size="sm"
                disabled={isPending}
                onClick={handleDeleteExam}
              >
                {copy.deleteExamButton}
              </Button>

              <div className="flex gap-2">
                <DialogClose asChild>
                  <Button variant="secondary" size="sm">
                    {dictionary.common.cancel}
                  </Button>
                </DialogClose>

                <Button
                  type="submit"
                  variant="accent"
                  size="sm"
                  disabled={isPending}
                >
                  {isPending
                    ? dictionary.common.loading
                    : dictionary.common.save}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Review & Grade Essay Dialog */}
      <Dialog
        open={reviewRow !== null}
        onOpenChange={(open) => {
          if (!open) {
            setReviewRow(null);
            setErrorMessage(null);
          }
        }}
      >
        <DialogContent
          title={reviewRow?.studentName ?? copy.reviewAnswersAction}
          description={
            reviewRow
              ? `NIS ${reviewRow.studentUsername} · ${reviewRow.violationCount} ${copy.violationsCountLabel}`
              : undefined
          }
          closeLabel={dictionary.common.close}
          size="lg"
        >
          {reviewRow ? (
            <form onSubmit={handleSaveEssayGrades} className="space-y-4">
              <div className="max-h-[60vh] space-y-3 overflow-y-auto pr-1">
                {reviewRow.answers.map((answerItem, index) => (
                  <InsetPanel key={answerItem.questionId} className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge
                        tone={
                          answerItem.type === "multiple_choice"
                            ? "blue"
                            : "orange"
                        }
                      >
                        #{index + 1} ·{" "}
                        {answerItem.type === "multiple_choice"
                          ? copy.typeMultipleChoice
                          : copy.typeEssay}
                      </Badge>

                      <Mono>
                        {answerItem.awardedPoints !== null
                          ? `${answerItem.awardedPoints} / ${answerItem.maxPoints}`
                          : `0..${answerItem.maxPoints}`}{" "}
                        {copy.pointsUnit}
                      </Mono>
                    </div>

                    <Body size="sm" className="font-medium">
                      {answerItem.prompt}
                    </Body>

                    {answerItem.type === "multiple_choice" ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          tone={
                            answerItem.selectedOption &&
                            answerItem.selectedOption ===
                              answerItem.correctOption
                              ? "green"
                              : "danger"
                          }
                          mono
                        >
                          {answerItem.selectedOption ?? "—"}
                        </Badge>
                        <Muted size="sm">
                          {copy.correctOptionLabel}:{" "}
                          {answerItem.correctOption ?? "—"}
                        </Muted>
                      </div>
                    ) : (
                      <div className="space-y-2.5 pt-1">
                        <div className="rounded-lg border border-border-default bg-surface p-2.5">
                          <Muted size="sm">
                            {copy.studentEssayAnswerLabel}
                          </Muted>
                          <Body size="sm" className="mt-1 whitespace-pre-wrap">
                            {answerItem.essayText?.trim()
                              ? answerItem.essayText
                              : copy.emptyAnswerLabel}
                          </Body>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                          <FormField
                            id={`essay-pts-${answerItem.questionId}`}
                            label={`${copy.awardedPointsLabel} (0–${answerItem.maxPoints})`}
                          >
                            <Input
                              id={`essay-pts-${answerItem.questionId}`}
                              type="number"
                              compact
                              min={0}
                              max={answerItem.maxPoints}
                              required
                              value={
                                essayDrafts[answerItem.questionId]?.points ?? ""
                              }
                              onChange={(event) =>
                                setEssayDrafts((current) => ({
                                  ...current,
                                  [answerItem.questionId]: {
                                    points: event.target.value,
                                    feedback:
                                      current[answerItem.questionId]
                                        ?.feedback ?? "",
                                  },
                                }))
                              }
                            />
                          </FormField>

                          <div className="sm:col-span-2">
                            <FormField
                              id={`essay-fb-${answerItem.questionId}`}
                              label={copy.feedbackLabel}
                            >
                              <Input
                                id={`essay-fb-${answerItem.questionId}`}
                                compact
                                value={
                                  essayDrafts[answerItem.questionId]
                                    ?.feedback ?? ""
                                }
                                onChange={(event) =>
                                  setEssayDrafts((current) => ({
                                    ...current,
                                    [answerItem.questionId]: {
                                      points:
                                        current[answerItem.questionId]
                                          ?.points ?? "",
                                      feedback: event.target.value,
                                    },
                                  }))
                                }
                              />
                            </FormField>
                          </div>
                        </div>
                      </div>
                    )}
                  </InsetPanel>
                ))}
              </div>

              {errorMessage ? (
                <FormMessage tone="error">{errorMessage}</FormMessage>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <DialogClose asChild>
                  <Button variant="secondary" size="sm">
                    {dictionary.common.close}
                  </Button>
                </DialogClose>

                {detail.hasEssayQuestions ? (
                  <Button
                    type="submit"
                    variant="accent"
                    size="sm"
                    disabled={isPending}
                  >
                    {isPending
                      ? dictionary.common.loading
                      : teacherCopy.gradeAction}
                  </Button>
                ) : null}
              </div>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
