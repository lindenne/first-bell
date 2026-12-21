"use client";

import { useState, type SubmitEvent } from "react";
import {
  Button,
  Caption,
  ConfirmButton,
  FormField,
  FormMessage,
  Input,
  Select,
  TextButton,
} from "@/components/foundations";
import {
  createScheduleSlotAction,
  deleteScheduleSlotAction,
  updateScheduleSlotAction,
} from "@/features/schedule/actions";
import {
  getNextLessonTime,
  getUsualLessonTimes,
} from "@/features/schedule/lesson-times";
import type {
  AdminScheduleClassOption,
  ScheduleSlotItem,
} from "@/features/schedule/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { SCHEDULE_DAYS, type ScheduleDayOfWeek } from "@/lib/schedule";
import { useAdminAction } from "../use-admin-action";
import type { LessonDraft } from "./types";

interface LessonFormProps {
  draft: LessonDraft;
  schoolClass: AdminScheduleClassOption;
  slots: ScheduleSlotItem[];
  onDone: () => void;
}

export function LessonForm({
  draft,
  schoolClass,
  slots,
  onDone,
}: LessonFormProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.schedule;
  const { slotId } = draft;
  const { errorMessage, isPending, runAction } = useAdminAction();

  function getSuggestedTime(day: ScheduleDayOfWeek) {
    return getNextLessonTime(
      slots.filter(
        (slot) => slot.classId === schoolClass.id && slot.dayOfWeek === day,
      ),
    );
  }

  const [lesson, setLesson] = useState({
    ...getSuggestedTime(draft.dayOfWeek),
    ...(draft.startTime && draft.endTime
      ? { startTime: draft.startTime, endTime: draft.endTime }
      : {}),
    classSubjectId: draft.classSubjectId,
    dayOfWeek: draft.dayOfWeek,
    room: draft.room ?? "",
  });
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const usualTimes = getUsualLessonTimes(
    slots,
    lesson.dayOfWeek,
    schoolClass.id,
  );
  const subjectName =
    schoolClass.subjects.find(
      (subject) => subject.classSubjectId === lesson.classSubjectId,
    )?.subjectName ?? "";

  function changeLesson(change: Partial<typeof lesson>) {
    setLesson((current) => ({ ...current, ...change }));
    setLastSaved(null);
  }

  function save(onSaved: () => void) {
    runAction(
      () =>
        slotId
          ? updateScheduleSlotAction({ slotId, ...lesson })
          : createScheduleSlotAction(lesson),
      onSaved,
    );
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const isAddingMore =
      event.submitter?.getAttribute("value") === "another";

    save(() => {
      if (!isAddingMore) {
        onDone();

        return;
      }

      setLastSaved(
        fillCopy(copy.lessonSaved, {
          subject: subjectName,
          start: lesson.startTime,
          end: lesson.endTime,
        }),
      );
      setLesson((current) => ({ ...current, ...getNextLessonTime([current]) }));
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <FormField id="lesson-subject" label={copy.subjectTeacherLabel}>
        <Select
          id="lesson-subject"
          required
          value={lesson.classSubjectId}
          onChange={(event) =>
            changeLesson({ classSubjectId: event.target.value })
          }
        >
          {schoolClass.subjects.map((subject) => (
            <option key={subject.classSubjectId} value={subject.classSubjectId}>
              {subject.subjectName}, {subject.teacherName}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField id="lesson-day" label={copy.dayLabel}>
        <Select
          id="lesson-day"
          value={lesson.dayOfWeek}
          onChange={(event) => {
            const dayOfWeek = Number(event.target.value) as ScheduleDayOfWeek;

            // Keeps the hours when an existing lesson only moves to another day.
            changeLesson(
              slotId
                ? { dayOfWeek }
                : { dayOfWeek, ...getSuggestedTime(dayOfWeek) },
            );
          }}
        >
          {SCHEDULE_DAYS.map((day) => (
            <option key={day} value={day}>
              {copy.days[day]}
            </option>
          ))}
        </Select>
      </FormField>

      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <FormField id="lesson-start" label={copy.startTimeLabel}>
            <Input
              id="lesson-start"
              type="time"
              required
              value={lesson.startTime}
              onChange={(event) =>
                changeLesson({ startTime: event.target.value })
              }
            />
          </FormField>

          <FormField id="lesson-end" label={copy.endTimeLabel}>
            <Input
              id="lesson-end"
              type="time"
              required
              value={lesson.endTime}
              onChange={(event) =>
                changeLesson({ endTime: event.target.value })
              }
            />
          </FormField>
        </div>

        {usualTimes.length > 0 ? (
          <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
            <Caption>{copy.usualTimes}</Caption>

            {usualTimes.map((usualTime) => (
              <TextButton
                key={`${usualTime.startTime}${usualTime.endTime}`}
                onClick={() => changeLesson(usualTime)}
              >
                {usualTime.startTime}–{usualTime.endTime}
              </TextButton>
            ))}
          </div>
        ) : null}
      </div>

      <FormField id="lesson-room" label={copy.roomLabel}>
        <Input
          id="lesson-room"
          maxLength={60}
          autoComplete="off"
          placeholder={copy.roomPlaceholder}
          value={lesson.room}
          onChange={(event) => changeLesson({ room: event.target.value })}
        />
      </FormField>

      {errorMessage ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}

      {lastSaved && !errorMessage ? (
        <Caption tone="primary" role="status" className="block">
          {lastSaved}
        </Caption>
      ) : null}

      <div className="space-y-3">
        <Button type="submit" fullWidth disabled={isPending}>
          {dictionary.common.save}
        </Button>

        {slotId ? null : (
          <Button
            type="submit"
            value="another"
            variant="secondary"
            fullWidth
            disabled={isPending}
          >
            {copy.saveAndAdd}
          </Button>
        )}
      </div>

      {slotId ? (
        <div className="border-t border-border-default pt-5">
          <ConfirmButton
            label={copy.removeLesson}
            question={copy.removeLessonQuestion}
            confirmLabel={copy.removeLesson}
            cancelLabel={dictionary.common.cancel}
            disabled={isPending}
            onConfirm={() =>
              runAction(() => deleteScheduleSlotAction(slotId), onDone)
            }
          />
        </div>
      ) : null}
    </form>
  );
}
