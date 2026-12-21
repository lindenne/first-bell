"use client";

import { ArrowRight, Clock, Plus, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  Badge,
  Button,
  CardLink,
  CardTitle,
  Checkbox,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  EmptyState,
  FormField,
  FormMessage,
  Input,
  Mono,
  Muted,
  Textarea,
} from "@/components/foundations";
import { createExamAction } from "@/features/exams/actions";
import type { ExamSummaryItem } from "@/features/exams/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";

interface TeacherExamsTabProps {
  classSubjectId: string;
  exams: ExamSummaryItem[];
}

export function TeacherExamsTab({
  classSubjectId,
  exams,
}: TeacherExamsTabProps) {
  const router = useRouter();
  const { locale, dictionary } = useLocale();
  const copy = dictionary.exams;

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("45");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [showScoreImmediately, setShowScoreImmediately] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleCreateExam(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await createExamAction({
        classSubjectIds: [classSubjectId],
        title,
        description,
        durationMinutes: Number(durationMinutes) || 45,
        startsAt: startsAt || undefined,
        endsAt: endsAt || undefined,
        shuffleQuestions,
        showScoreImmediately,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to create exam.");

        return;
      }

      setTitle("");
      setDescription("");
      setDurationMinutes("45");
      setStartsAt("");
      setEndsAt("");
      setIsCreateOpen(false);

      if (result.examId) {
        router.push(`/teacher/exams/${result.examId}`);
      } else {
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog
          open={isCreateOpen}
          onOpenChange={(open) => {
            setIsCreateOpen(open);
            setErrorMessage(null);
          }}
        >
          <DialogTrigger asChild>
            <Button size="sm" variant="accent">
              <Plus className="h-3.5 w-3.5" />
              <span>{copy.createButton}</span>
            </Button>
          </DialogTrigger>

          <DialogContent
            title={copy.createDialogTitle}
            closeLabel={dictionary.common.close}
          >
            <form onSubmit={handleCreateExam} className="space-y-4">
              <FormField id="new-exam-title" label={copy.titleLabel}>
                <Input
                  id="new-exam-title"
                  required
                  maxLength={160}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder={copy.titlePlaceholder}
                />
              </FormField>

              <FormField id="new-exam-description" label={copy.descriptionLabel}>
                <Textarea
                  id="new-exam-description"
                  rows={2}
                  maxLength={2000}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder={copy.descriptionPlaceholder}
                />
              </FormField>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <FormField id="new-exam-duration" label={copy.durationLabel}>
                  <Input
                    id="new-exam-duration"
                    type="number"
                    min={5}
                    max={240}
                    required
                    value={durationMinutes}
                    onChange={(event) => setDurationMinutes(event.target.value)}
                  />
                </FormField>

                <FormField id="new-exam-start" label={copy.startsAtLabel}>
                  <Input
                    id="new-exam-start"
                    type="datetime-local"
                    value={startsAt}
                    onChange={(event) => setStartsAt(event.target.value)}
                  />
                </FormField>

                <FormField id="new-exam-end" label={copy.endsAtLabel}>
                  <Input
                    id="new-exam-end"
                    type="datetime-local"
                    value={endsAt}
                    onChange={(event) => setEndsAt(event.target.value)}
                  />
                </FormField>
              </div>

              <div className="space-y-2">
                <Checkbox
                  id="new-exam-shuffle"
                  checked={shuffleQuestions}
                  onChange={setShuffleQuestions}
                  label={copy.shuffleLabel}
                />

                <Checkbox
                  id="new-exam-show-score"
                  checked={showScoreImmediately}
                  onChange={setShowScoreImmediately}
                  label={copy.showScoreLabel}
                />
              </div>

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
                  {isPending ? dictionary.common.loading : copy.createButton}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {exams.length === 0 ? (
        <EmptyState
          title={copy.noExamsTitle}
          description={copy.noExamsDescription}
        />
      ) : (
        <div className="space-y-3">
          {exams.map((examItem) => (
            <CardLink
              key={examItem.examId}
              href={`/teacher/exams/${examItem.examId}`}
              className="flex flex-wrap items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={examItem.isPublished ? "green" : "neutral"}>
                    {examItem.isPublished
                      ? copy.publishedBadge
                      : copy.draftBadge}
                  </Badge>

                  <Mono>
                    {examItem.questionCount} {copy.questionsCountLabel} ·{" "}
                    {examItem.durationMinutes} {copy.minutesUnit}
                  </Mono>

                  {examItem.lockedCount > 0 ? (
                    <Badge tone="danger" mono>
                      <ShieldAlert className="h-3 w-3" />
                      {examItem.lockedCount} {copy.statusLocked}
                    </Badge>
                  ) : null}

                  {examItem.pendingReviewCount > 0 ? (
                    <Badge tone="orange" mono>
                      {examItem.pendingReviewCount} {copy.statusPendingReview}
                    </Badge>
                  ) : null}
                </div>

                <CardTitle size="sm">{examItem.title}</CardTitle>

                <div className="flex flex-wrap items-center gap-3">
                  <Muted size="sm">
                    {examItem.submittedCount}/{examItem.totalStudents}{" "}
                    {dictionary.student.submitted}
                  </Muted>

                  {examItem.endsAt ? (
                    <Muted size="sm" className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      <span>
                        {formatShortDateTime(examItem.endsAt, locale)}
                      </span>
                    </Muted>
                  ) : null}
                </div>
              </div>

              <ArrowRight className="h-4 w-4 shrink-0 text-ink-muted" />
            </CardLink>
          ))}
        </div>
      )}
    </div>
  );
}
