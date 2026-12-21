"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@/components/foundations";
import { createExamAction } from "@/features/exams/actions";
import type { ExamSettings } from "@/features/exams/types";
import { useLocale } from "@/lib/i18n/context";
import { ExamSettingsForm } from "./ExamSettingsForm";

interface CreateExamDialogProps {
  classSubjectId: string;
}

const NEW_EXAM_SETTINGS: ExamSettings = {
  title: "",
  description: "",
  durationMinutes: 45,
  startsAt: null,
  endsAt: null,
  shuffleQuestions: true,
  showScoreImmediately: true,
};

export function CreateExamDialog({ classSubjectId }: CreateExamDialogProps) {
  const router = useRouter();
  const { dictionary } = useLocale();
  const copy = dictionary.exams;
  const [isOpen, setIsOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleCreate(settings: ExamSettings) {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await createExamAction({
        ...settings,
        classSubjectIds: [classSubjectId],
        startsAt: settings.startsAt ?? undefined,
        endsAt: settings.endsAt ?? undefined,
      });

      if (!result.ok || !result.examId) {
        setErrorMessage(result.error ?? dictionary.common.actionFailed);

        return;
      }

      // Next keeps the page we leave in memory, so close first or Back reopens it.
      setIsOpen(false);
      router.push(`/teacher/exams/${result.examId}`);
    });
  }

  function handleOpenChange(shouldOpen: boolean) {
    setIsOpen(shouldOpen);
    setErrorMessage(null);
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="secondary">{copy.createButton}</Button>
      </DialogTrigger>

      <DialogContent
        title={copy.createDialogTitle}
        closeLabel={dictionary.common.close}
      >
        <ExamSettingsForm
          initialSettings={NEW_EXAM_SETTINGS}
          submitLabel={copy.createButton}
          errorMessage={errorMessage}
          isPending={isPending}
          onSubmit={handleCreate}
        />
      </DialogContent>
    </Dialog>
  );
}
