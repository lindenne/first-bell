"use client";

import { useState, type ReactNode, type SubmitEvent } from "react";
import {
  Button,
  Checkbox,
  DialogClose,
  FormField,
  Input,
  Notice,
  Textarea,
} from "@/components/foundations";
import type { ExamSettings } from "@/features/exams/types";
import { formatDateTimeInput } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";

interface ExamSettingsFormProps {
  initialSettings: ExamSettings;
  submitLabel: string;
  errorMessage: string | null;
  isPending: boolean;
  onSubmit: (settings: ExamSettings) => void;
  children?: ReactNode;
}

function toIsoTime(localTime: string): string | null {
  return localTime ? new Date(localTime).toISOString() : null;
}

export function ExamSettingsForm({
  initialSettings,
  submitLabel,
  errorMessage,
  isPending,
  onSubmit,
  children,
}: ExamSettingsFormProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.exams;

  const [title, setTitle] = useState(initialSettings.title);
  const [description, setDescription] = useState(initialSettings.description);
  const [durationText, setDurationText] = useState(
    String(initialSettings.durationMinutes),
  );
  const [startsAt, setStartsAt] = useState(
    formatDateTimeInput(initialSettings.startsAt),
  );
  const [endsAt, setEndsAt] = useState(
    formatDateTimeInput(initialSettings.endsAt),
  );
  const [shuffleQuestions, setShuffleQuestions] = useState(
    initialSettings.shuffleQuestions,
  );
  const [showScoreImmediately, setShowScoreImmediately] = useState(
    initialSettings.showScoreImmediately,
  );

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    onSubmit({
      title,
      description,
      durationMinutes: Number(durationText),
      startsAt: toIsoTime(startsAt),
      endsAt: toIsoTime(endsAt),
      shuffleQuestions,
      showScoreImmediately,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <FormField id="exam-title" label={copy.titleLabel}>
        <Input
          id="exam-title"
          required
          maxLength={160}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={copy.titlePlaceholder}
        />
      </FormField>

      <FormField id="exam-description" label={copy.descriptionLabel}>
        <Textarea
          id="exam-description"
          rows={2}
          maxLength={2000}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder={copy.descriptionPlaceholder}
        />
      </FormField>

      <FormField id="exam-duration" label={copy.durationLabel}>
        <Input
          id="exam-duration"
          type="number"
          min={5}
          max={240}
          required
          value={durationText}
          onChange={(event) => setDurationText(event.target.value)}
          className="sm:max-w-32"
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="exam-start" label={copy.startsAtLabel}>
          <Input
            id="exam-start"
            type="datetime-local"
            value={startsAt}
            onChange={(event) => setStartsAt(event.target.value)}
          />
        </FormField>

        <FormField id="exam-end" label={copy.endsAtLabel}>
          <Input
            id="exam-end"
            type="datetime-local"
            value={endsAt}
            onChange={(event) => setEndsAt(event.target.value)}
          />
        </FormField>
      </div>

      <div className="space-y-3">
        <Checkbox
          id="exam-shuffle"
          checked={shuffleQuestions}
          onChange={setShuffleQuestions}
          label={copy.shuffleLabel}
        />

        <Checkbox
          id="exam-show-score"
          checked={showScoreImmediately}
          onChange={setShowScoreImmediately}
          label={copy.showScoreLabel}
        />
      </div>

      {errorMessage ? <Notice tone="danger">{errorMessage}</Notice> : null}

      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        {children}

        <div className="ml-auto flex items-center gap-3">
          <DialogClose asChild>
            <Button variant="secondary">{dictionary.common.cancel}</Button>
          </DialogClose>

          <Button type="submit" disabled={isPending}>
            {isPending ? dictionary.common.loading : submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}
