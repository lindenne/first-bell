"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import {
  Button,
  Checkbox,
  FormField,
  Input,
  Notice,
  Select,
  Textarea,
} from "@/components/foundations";
import { FileCollector } from "@/components/media/FileCollector";
import { submitBullyingReportAction } from "@/features/reports/actions";
import type {
  ReportCategory,
  TrustedTeacherOption,
} from "@/features/reports/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { uploadFiles } from "@/lib/upload-client";

interface ReportFormProps {
  teacherOptions: TrustedTeacherOption[];
  onSent: (code: string) => void;
}

const CATEGORIES: ReportCategory[] = [
  "verbal",
  "physical",
  "cyber",
  "exclusion",
  "other",
];
const MIN_STORY_LENGTH = 30;
const COUNSELOR = "";

export function ReportForm({ teacherOptions, onSent }: ReportFormProps) {
  const { dictionary } = useLocale();
  const reportCopy = dictionary.reports;
  const copy = reportCopy.student;
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<ReportCategory | "">("");
  const [location, setLocation] = useState("");
  const [incidentDate, setIncidentDate] = useState("");
  const [teacherId, setTeacherId] = useState(COUNSELOR);
  const [files, setFiles] = useState<File[]>([]);
  const [isTruthful, setIsTruthful] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const missingLength = MIN_STORY_LENGTH - description.trim().length;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (missingLength > 0) {
      setErrorMessage(fillCopy(copy.storyTooShort, { count: missingLength }));

      return;
    }

    if (!category) {
      setErrorMessage(copy.chooseCategory);

      return;
    }

    if (!isTruthful) {
      setErrorMessage(copy.pledgeMissing);

      return;
    }

    startTransition(async () => {
      const upload =
        files.length > 0
          ? await uploadFiles(files)
          : { attachmentIds: [], error: undefined };

      if (upload.error) {
        setErrorMessage(upload.error);

        return;
      }

      const result = await submitBullyingReportAction({
        category,
        location,
        incidentDate: incidentDate || undefined,
        description,
        trustedTeacherId: teacherId || undefined,
        attachmentIds: upload.attachmentIds,
        honestyConfirmed: isTruthful,
      });

      if (!result.ok || !result.trackingCode) {
        setErrorMessage(
          result.reason === "limit"
            ? copy.submitLimit
            : (result.error ?? dictionary.common.actionFailed),
        );

        return;
      }

      onSent(result.trackingCode);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-7">
      <FormField
        id="report-description"
        label={reportCopy.descriptionLabel}
        hint={
          missingLength > 0
            ? fillCopy(copy.storyHint, { count: missingLength })
            : undefined
        }
      >
        <Textarea
          id="report-description"
          required
          maxLength={5000}
          rows={6}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder={reportCopy.descriptionPlaceholder}
        />
      </FormField>

      <FormField id="report-category" label={reportCopy.categoryLabel}>
        <Select
          id="report-category"
          required
          value={category}
          onChange={(event) =>
            setCategory(event.target.value as ReportCategory | "")
          }
        >
          <option value="" disabled>
            {copy.chooseCategory}
          </option>

          {CATEGORIES.map((value) => (
            <option key={value} value={value}>
              {reportCopy.categories[value]}
            </option>
          ))}
        </Select>
      </FormField>

      <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 sm:gap-4">
        <FormField id="report-location" label={reportCopy.locationLabel}>
          <Input
            id="report-location"
            required
            minLength={2}
            maxLength={160}
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            placeholder={reportCopy.locationPlaceholder}
          />
        </FormField>

        <FormField id="report-date" label={reportCopy.incidentDateLabel}>
          <Input
            id="report-date"
            maxLength={80}
            value={incidentDate}
            onChange={(event) => setIncidentDate(event.target.value)}
            placeholder={reportCopy.incidentDatePlaceholder}
          />
        </FormField>
      </div>

      <FormField
        id="report-teacher"
        label={copy.recipientLabel}
        hint={copy.recipientHint}
      >
        <Select
          id="report-teacher"
          value={teacherId}
          onChange={(event) => setTeacherId(event.target.value)}
        >
          <option value={COUNSELOR}>{copy.counselor}</option>

          {teacherOptions.map((teacher) => (
            <option key={teacher.id} value={teacher.id}>
              {teacher.fullName}
              {teacher.isHomeroom ? ` (${reportCopy.homeroomTag})` : ""}
            </option>
          ))}
        </Select>
      </FormField>

      <FileCollector
        id="report-evidence"
        label={reportCopy.evidenceLabel}
        hint={copy.evidenceHint}
        files={files}
        onChange={setFiles}
        isPhotoOnly
        disabled={isPending}
      />

      <Checkbox
        id="report-honesty-pledge"
        checked={isTruthful}
        onChange={setIsTruthful}
        label={reportCopy.honestyPledge}
      />

      {errorMessage ? <Notice tone="danger">{errorMessage}</Notice> : null}

      <Button type="submit" className="w-full sm:w-auto" disabled={isPending}>
        {isPending ? dictionary.common.loading : reportCopy.submitButton}
      </Button>
    </form>
  );
}
