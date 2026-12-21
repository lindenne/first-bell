"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  Button,
  ConfirmButton,
  Copy,
  Dialog,
  DialogContent,
  Notice,
  PageHeader,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/foundations";
import { deleteExamAction, updateExamAction } from "@/features/exams/actions";
import type { ExamSettings, TeacherExamDetail } from "@/features/exams/types";
import type { ActionResult } from "@/features/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { ExamQuestions } from "./ExamQuestions";
import { ExamResults } from "./ExamResults";
import { ExamSettingsForm } from "./ExamSettingsForm";
import { useExamMonitor } from "./use-exam-monitor";

interface TeacherExamProps {
  initialDetail: TeacherExamDetail;
}

export function TeacherExam({ initialDetail }: TeacherExamProps) {
  const router = useRouter();
  const { locale, dictionary } = useLocale();
  const examCopy = dictionary.exams;
  const copy = examCopy.teacher;
  const { detail, refresh } = useExamMonitor(initialDetail);

  const [isEditing, setIsEditing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const openDate = formatShortDateTime(detail.startsAt, locale);
  const closeDate = formatShortDateTime(detail.endsAt, locale);
  const metaParts = [
    fillCopy(copy.pageMeta, {
      minutes: detail.durationMinutes,
      points: detail.totalPoints,
    }),
    openDate ? fillCopy(copy.opens, { date: openDate }) : null,
    closeDate ? fillCopy(copy.closes, { date: closeDate }) : null,
    detail.isPublished ? null : `${copy.draft}: ${copy.draftHint}`,
  ].filter(Boolean);

  /** Resolves to true when the action worked, and shows what went wrong if not. */
  async function runAction(action: Promise<ActionResult>): Promise<boolean> {
    setErrorMessage(null);
    const result = await action;

    if (!result.ok) {
      setErrorMessage(result.error ?? copy.actionFailed);
    }

    return result.ok;
  }

  function saveExam(settings: ExamSettings, isPublished: boolean) {
    startTransition(async () => {
      const isSaved = await runAction(
        updateExamAction({
          examId: detail.examId,
          title: settings.title,
          description: settings.description,
          durationMinutes: settings.durationMinutes,
          startsAt: settings.startsAt ?? undefined,
          endsAt: settings.endsAt ?? undefined,
          shuffleQuestions: settings.shuffleQuestions,
          showScoreImmediately: settings.showScoreImmediately,
          isPublished,
        }),
      );

      if (isSaved) {
        setIsEditing(false);
        await refresh();
      }
    });
  }

  function handleDelete() {
    startTransition(async () => {
      if (await runAction(deleteExamAction(detail.examId))) {
        // Next keeps the page we leave in memory, so close first or Back reopens it.
        setIsEditing(false);
        router.push(`/teacher/classes/${detail.classSubjectId}?tab=exams`);
      }
    });
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title={detail.title}
        parentHref={`/teacher/classes/${detail.classSubjectId}?tab=exams`}
        parentLabel={`${detail.className} ${detail.subjectName}`}
        meta={metaParts.join(". ")}
      >
        <Button
          variant="secondary"
          onClick={() => {
            setErrorMessage(null);
            setIsEditing(true);
          }}
        >
          {examCopy.editSettingsButton}
        </Button>

        <Button
          variant={detail.isPublished ? "secondary" : "primary"}
          disabled={isPending}
          onClick={() => saveExam(detail, !detail.isPublished)}
        >
          {detail.isPublished ? examCopy.unpublishAction : examCopy.publishAction}
        </Button>
      </PageHeader>

      {detail.description ? (
        <Copy className="max-w-3xl whitespace-pre-wrap wrap-break-word">
          {detail.description}
        </Copy>
      ) : null}

      {errorMessage && !isEditing ? (
        <Notice tone="danger">{errorMessage}</Notice>
      ) : null}

      <Tabs
        defaultValue={detail.questions.length === 0 ? "questions" : "results"}
      >
        <TabsList plain>
          <TabsTrigger plain value="results">
            {examCopy.monitorTab}
          </TabsTrigger>

          <TabsTrigger plain value="questions">
            {examCopy.questionsTab} {detail.questions.length}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="results" className="pt-4">
          <ExamResults detail={detail} onChanged={refresh} />
        </TabsContent>

        <TabsContent value="questions" className="pt-4">
          <ExamQuestions
            examId={detail.examId}
            questions={detail.questions}
            onChanged={refresh}
          />
        </TabsContent>
      </Tabs>

      <Dialog open={isEditing} onOpenChange={setIsEditing}>
        <DialogContent
          title={examCopy.editSettingsButton}
          closeLabel={dictionary.common.close}
        >
          <ExamSettingsForm
            initialSettings={detail}
            submitLabel={dictionary.common.save}
            errorMessage={errorMessage}
            isPending={isPending}
            onSubmit={(settings) => saveExam(settings, detail.isPublished)}
          >
            <ConfirmButton
              label={examCopy.deleteExamButton}
              question={copy.deleteExamAsk}
              confirmLabel={dictionary.teacher.deletePost}
              cancelLabel={dictionary.common.cancel}
              disabled={isPending}
              onConfirm={handleDelete}
            />
          </ExamSettingsForm>
        </DialogContent>
      </Dialog>
    </div>
  );
}
