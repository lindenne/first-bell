"use client";

import { useState, type SubmitEvent } from "react";
import {
  Button,
  ButtonLink,
  Caption,
  Copy,
  FormMessage,
  RowList,
  Select,
  TextButton,
} from "@/components/foundations";
import { saveClassTeachersAction } from "@/features/admin/class-actions";
import type { AdminClassDetail } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { useAdminAction } from "../use-admin-action";
import { SubjectTeacherRow } from "./SubjectTeacherRow";
import { TeacherSelect } from "./TeacherSelect";

interface ClassTeachersFormProps {
  detail: AdminClassDetail;
}

/** Every subject with its teacher, changed freely and then saved in one go. */
export function ClassTeachersForm({ detail }: ClassTeachersFormProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.classPage;
  const { errorMessage, isPending, runAction } = useAdminAction();
  const [isSaved, setIsSaved] = useState(false);
  const [homeroomDraft, setHomeroomDraft] = useState<string | null>();
  const [drafts, setDrafts] = useState<Record<string, string | null>>({});

  const homeroomTeacherId =
    homeroomDraft === undefined ? detail.homeroomTeacherId : homeroomDraft;
  const lessons = detail.subjects.map((subject) => ({
    subject,
    teacherId:
      subject.subjectId in drafts
        ? drafts[subject.subjectId]
        : subject.teacherId,
  }));
  const changeCount =
    lessons.filter(
      ({ subject, teacherId }) => teacherId !== subject.teacherId,
    ).length + (homeroomTeacherId === detail.homeroomTeacherId ? 0 : 1);
  const activeTeacherIds = new Set(
    detail.teachers
      .filter((teacher) => teacher.isActive)
      .map((teacher) => teacher.id),
  );

  function setTeacher(subjectId: string, teacherId: string | null) {
    setIsSaved(false);
    setDrafts((current) => ({ ...current, [subjectId]: teacherId }));
  }

  function copyFromClass(classId: string) {
    const sourceClass = detail.otherClasses.find(
      (otherClass) => otherClass.id === classId,
    );
    const copiedTeachers = Object.entries(
      sourceClass?.teacherBySubject ?? {},
    ).filter(([, teacherId]) => activeTeacherIds.has(teacherId));

    setIsSaved(false);
    setDrafts((current) => ({
      ...current,
      ...Object.fromEntries(copiedTeachers),
    }));
  }

  function discardChanges() {
    setHomeroomDraft(undefined);
    setDrafts({});
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    runAction(
      () =>
        saveClassTeachersAction({
          classId: detail.id,
          homeroomTeacherId,
          lessons: lessons.map(({ subject, teacherId }) => ({
            subjectId: subject.subjectId,
            teacherId,
          })),
        }),
      () => {
        discardChanges();
        setIsSaved(true);
      },
    );
  }

  if (detail.subjects.length === 0) {
    return (
      <div className="space-y-6">
        <Copy>{copy.needsSubjects}</Copy>

        <ButtonLink href="/admin/subjects">
          {dictionary.admin.subjects}
        </ButtonLink>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      {detail.otherClasses.length > 0 ? (
        <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Caption>{copy.copyFrom}</Caption>

          <Select
            compact
            fullWidth={false}
            aria-label={copy.copyFrom}
            value=""
            onChange={(event) => copyFromClass(event.target.value)}
          >
            <option value="" disabled>
              {copy.chooseClass}
            </option>

            {detail.otherClasses.map((otherClass) => (
              <option key={otherClass.id} value={otherClass.id}>
                {otherClass.name}
              </option>
            ))}
          </Select>
        </div>
      ) : null}

      <RowList>
        <li className="grid gap-x-8 gap-y-2 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] sm:items-center">
          <Caption tone="primary" emphasis>
            {copy.homeroom}
          </Caption>

          <TeacherSelect
            label={copy.homeroom}
            emptyLabel={copy.notChosen}
            teachers={detail.teachers}
            showsHomeroom
            value={homeroomTeacherId}
            onChange={(teacherId) => {
              setIsSaved(false);
              setHomeroomDraft(teacherId);
            }}
          />
        </li>

        {lessons.map(({ subject, teacherId }) => (
          <SubjectTeacherRow
            key={subject.subjectId}
            subject={subject}
            teachers={detail.teachers}
            teacherId={teacherId}
            onChange={(nextTeacherId) =>
              setTeacher(subject.subjectId, nextTeacherId)
            }
          />
        ))}
      </RowList>

      <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-4 bg-canvas py-4">
        <div className="min-w-0" aria-live="polite">
          {errorMessage ? (
            <FormMessage tone="error">{errorMessage}</FormMessage>
          ) : null}

          {!errorMessage && changeCount > 0 ? (
            <Caption tone="primary" emphasis>
              {fillCopy(copy.unsaved, { count: changeCount })}
            </Caption>
          ) : null}

          {changeCount === 0 && isSaved ? (
            <Caption>{copy.saved}</Caption>
          ) : null}
        </div>

        <div className="flex items-center gap-6">
          {changeCount > 0 ? (
            <TextButton disabled={isPending} onClick={discardChanges}>
              {copy.discard}
            </TextButton>
          ) : null}

          <Button type="submit" disabled={isPending || changeCount === 0}>
            {dictionary.common.save}
          </Button>
        </div>
      </div>
    </form>
  );
}
