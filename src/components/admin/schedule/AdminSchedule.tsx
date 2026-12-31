"use client";

import { useState } from "react";
import {
  ButtonLink,
  ChoiceGroup,
  Copy,
  FilterRow,
  PageHeader,
  Select,
} from "@/components/foundations";
import { findTimetableClashes } from "@/features/schedule/clashes";
import type {
  AdminSchedulePageData,
  ScheduleSlotItem,
} from "@/features/schedule/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { SCHEDULE_DAYS, type ScheduleDayOfWeek } from "@/lib/schedule";
import { ClashList } from "./ClashList";
import { DayColumn } from "./DayColumn";
import { LessonDialog } from "./LessonDialog";
import type { LessonDraft, TimetableView } from "./types";
import { UnscheduledLessons } from "./UnscheduledLessons";

interface AdminScheduleProps {
  data: AdminSchedulePageData;
  initialClassId?: string;
}

export function AdminSchedule({ data, initialClassId }: AdminScheduleProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.schedule;
  const [view, setView] = useState<TimetableView>("class");
  const [classId, setClassId] = useState(initialClassId ?? "");
  const [teacherId, setTeacherId] = useState("");
  const [visibleDay, setVisibleDay] = useState<ScheduleDayOfWeek>(1);
  const [draft, setDraft] = useState<LessonDraft | null>(null);

  const schoolClass =
    data.classes.find((candidate) => candidate.id === classId) ??
    data.classes[0];
  const teachers = Array.from(
    new Map(
      data.classes.flatMap((candidate) =>
        candidate.subjects.map((subject): [string, string] => [
          subject.teacherId,
          subject.teacherName,
        ]),
      ),
    ),
    ([id, name]) => ({ id, name }),
  ).sort((firstTeacher, secondTeacher) =>
    firstTeacher.name.localeCompare(secondTeacher.name),
  );
  const teacher =
    teachers.find((candidate) => candidate.id === teacherId) ?? teachers[0];
  const clashes = findTimetableClashes(data.slots);
  const clashingIds = new Set(
    clashes.flatMap((clash) => [clash.first.id, clash.second.id]),
  );
  const isClassView = view === "class";
  const visibleSlots = data.slots.filter((slot) =>
    isClassView
      ? slot.classId === schoolClass?.id
      : slot.teacherId === teacher?.id,
  );

  if (!schoolClass) {
    return (
      <div className="space-y-8">
        <PageHeader title={dictionary.admin.schedule} />

        <Copy>{copy.needsClasses}</Copy>

        <ButtonLink href="/admin/classes">{copy.openClasses}</ButtonLink>
      </div>
    );
  }

  function openSlot(slot: ScheduleSlotItem) {
    setDraft({
      slotId: slot.id,
      classId: slot.classId,
      classSubjectId: slot.classSubjectId,
      dayOfWeek: slot.dayOfWeek,
      startTime: slot.startTime,
      endTime: slot.endTime,
      room: slot.room ?? "",
    });
  }

  function openNew(dayOfWeek: ScheduleDayOfWeek, classSubjectId?: string) {
    setDraft({
      slotId: null,
      classId: schoolClass.id,
      classSubjectId:
        classSubjectId ?? schoolClass.subjects[0]?.classSubjectId ?? "",
      dayOfWeek,
    });
  }

  function countUnscheduled(candidate: (typeof data.classes)[number]): number {
    return candidate.subjects.filter(
      (subject) =>
        !data.slots.some(
          (slot) => slot.classSubjectId === subject.classSubjectId,
        ),
    ).length;
  }

  function describeClass(candidate: (typeof data.classes)[number]): string {
    const unscheduledCount = countUnscheduled(candidate);

    return unscheduledCount > 0
      ? fillCopy(copy.classIncomplete, {
          name: candidate.name,
          count: unscheduledCount,
        })
      : candidate.name;
  }

  return (
    <div className="space-y-10">
      <PageHeader
        title={dictionary.admin.schedule}
        meta={data.academicYearName}
      >
        <ButtonLink href="/admin/schedule/import">
          {copy.importList.title}
        </ButtonLink>
      </PageHeader>

      {clashes.length > 0 ? (
        <ClashList clashes={clashes} onOpen={openSlot} />
      ) : null}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <ChoiceGroup
          name="timetable-view"
          label={copy.viewLabel}
          options={[
            { value: "class", label: copy.byClass },
            { value: "teacher", label: copy.byTeacher },
          ]}
          value={view}
          onChange={setView}
        />

        {isClassView ? (
          <Select
            aria-label={copy.classLabel}
            value={schoolClass.id}
            onChange={(event) => setClassId(event.target.value)}
            className="sm:w-64"
            fullWidth
          >
            {data.classes.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {describeClass(candidate)}
              </option>
            ))}
          </Select>
        ) : (
          <Select
            aria-label={copy.teacherLabel}
            value={teacher?.id ?? ""}
            onChange={(event) => setTeacherId(event.target.value)}
            className="sm:w-64"
            fullWidth
          >
            {teachers.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.name}
              </option>
            ))}
          </Select>
        )}
      </div>

      {isClassView && schoolClass.subjects.length === 0 ? (
        <div className="space-y-6 border-t border-border-default pt-8">
          <Copy>{copy.noMappedSubjectsHint}</Copy>

          <ButtonLink href={`/admin/classes/${schoolClass.id}`}>
            {copy.chooseTeachers}
          </ButtonLink>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="lg:hidden">
            <FilterRow
              label={copy.dayLabel}
              options={SCHEDULE_DAYS.map((day) => ({
                value: day,
                label: copy.shortDays[day],
                count: visibleSlots.filter((slot) => slot.dayOfWeek === day)
                  .length,
              }))}
              value={visibleDay}
              onChange={setVisibleDay}
            />
          </div>

          <div className="lg:grid lg:grid-cols-6 lg:gap-x-5">
            {SCHEDULE_DAYS.map((day) => (
              <DayColumn
                key={day}
                title={copy.days[day]}
                slots={visibleSlots.filter((slot) => slot.dayOfWeek === day)}
                view={view}
                clashingIds={clashingIds}
                isShownOnPhone={day === visibleDay}
                onOpen={openSlot}
                onAdd={isClassView ? () => openNew(day) : undefined}
              />
            ))}
          </div>
        </div>
      )}

      {isClassView ? (
        <UnscheduledLessons
          subjects={schoolClass.subjects.filter(
            (subject) =>
              !visibleSlots.some(
                (slot) => slot.classSubjectId === subject.classSubjectId,
              ),
          )}
          onAdd={(classSubjectId) => openNew(visibleDay, classSubjectId)}
        />
      ) : null}

      <LessonDialog
        data={data}
        draft={draft}
        onClose={() => setDraft(null)}
      />
    </div>
  );
}
