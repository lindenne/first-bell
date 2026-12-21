"use client";

import {
  Button,
  Caption,
  FormField,
  Input,
  TextButton,
} from "@/components/foundations";
import { countStatuses, describeCounts } from "@/features/attendance/roll-call";
import type { RollCallDraft, RollCallEntry } from "@/features/attendance/types";
import type { TeacherRosterStudent } from "@/features/teacher/types";
import { useLocale } from "@/lib/i18n/context";
import { RollCallRow } from "./RollCallRow";

interface RollCallProps {
  roster: TeacherRosterStudent[];
  draft: RollCallDraft;
  isRecorded: boolean;
  isChanged: boolean;
  isSaving: boolean;
  hasSaveFailed: boolean;
  onChange: (nextDraft: RollCallDraft) => void;
  onSave: () => void;
}

export function RollCall({
  roster,
  draft,
  isRecorded,
  isChanged,
  isSaving,
  hasSaveFailed,
  onChange,
  onSave,
}: RollCallProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.attendance;
  const counts = countStatuses(draft);
  const hasExceptions = counts.present < roster.length;
  const isSaved = isRecorded && !isChanged;

  function handleEntryChange(studentId: string, nextEntry: RollCallEntry) {
    onChange({
      ...draft,
      statuses: { ...draft.statuses, [studentId]: nextEntry },
    });
  }

  function handleMarkAllPresent() {
    onChange({
      ...draft,
      statuses: Object.fromEntries(
        roster.map((student) => [
          student.studentId,
          { status: "present", note: "" },
        ]),
      ),
    });
  }

  return (
    <div>
      <div className="flex min-h-11 items-center justify-between gap-4 pb-2">
        <Caption>{copy.rollCallHint}</Caption>

        {hasExceptions ? (
          <TextButton disabled={isSaving} onClick={handleMarkAllPresent}>
            {copy.resetAllPresent}
          </TextButton>
        ) : null}
      </div>

      <ul className="divide-y divide-border-default border-y border-border-default">
        {roster.map((student) => (
          <RollCallRow
            key={student.studentId}
            student={student}
            entry={draft.statuses[student.studentId]}
            disabled={isSaving}
            onChange={(nextEntry) =>
              handleEntryChange(student.studentId, nextEntry)
            }
          />
        ))}
      </ul>

      <div className="py-8">
        <FormField id="attendance-topic-note" label={copy.topicNoteLabel}>
          <Input
            id="attendance-topic-note"
            maxLength={240}
            value={draft.topicNote}
            disabled={isSaving}
            onChange={(event) =>
              onChange({ ...draft, topicNote: event.target.value })
            }
            placeholder={copy.topicNotePlaceholder}
          />
        </FormField>
      </div>

      <div className="sticky bottom-0 z-10 flex items-center justify-between gap-4 border-t border-border-default bg-canvas py-4">
        <div className="min-w-0" aria-live="polite">
          <Caption tone="primary" emphasis className="block">
            {describeCounts(counts, copy.statusWords)}
          </Caption>

          {hasSaveFailed ? (
            <Caption tone="danger" className="block">
              {copy.saveFailed}
            </Caption>
          ) : null}

          {!hasSaveFailed && isSaved ? (
            <Caption className="block">{copy.savedMessage}</Caption>
          ) : null}

          {!hasSaveFailed && !isSaved ? (
            <Caption className="block">
              {counts.absent > 0 ? copy.absentNotice : copy.notSavedYet}
            </Caption>
          ) : null}
        </div>

        <Button
          disabled={isSaving || isSaved}
          onClick={onSave}
          className="shrink-0"
        >
          {isSaving ? dictionary.common.loading : copy.saveAction}
        </Button>
      </div>
    </div>
  );
}
