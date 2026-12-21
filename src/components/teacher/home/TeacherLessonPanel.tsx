"use client";

import type { ReactNode } from "react";
import {
  ButtonLink,
  Copy,
  Headline,
  TextLink,
} from "@/components/foundations";
import { RosterWall } from "@/components/wall/RosterWall";
import type { TeachingDay } from "@/features/schedule/types";
import { useLocale } from "@/lib/i18n/context";

interface TeacherLessonPanelProps {
  teachingDay: TeachingDay | null;
  hasSchedule: boolean;
}

/** Puts the lesson that matters right now on the school wall. */
export function TeacherLessonPanel({
  teachingDay,
  hasSchedule,
}: TeacherLessonPanelProps) {
  return (
    <section className="relative isolate flex min-h-80 flex-col justify-end overflow-hidden rounded-md bg-brand-shade p-6 text-brand-on-navy sm:p-8 lg:min-h-96">
      <RosterWall sizes="(min-width: 1024px) 60vw, 140vw" />

      <div className="absolute inset-x-0 bottom-0 -z-10 h-4/5 bg-linear-to-t from-brand-shade/90 to-transparent" />

      {teachingDay ? (
        <LessonSummary teachingDay={teachingDay} hasSchedule={hasSchedule} />
      ) : null}
    </section>
  );
}

function LessonSummary({
  teachingDay,
  hasSchedule,
}: {
  teachingDay: TeachingDay;
  hasSchedule: boolean;
}) {
  const { dictionary } = useLocale();
  const copy = dictionary.teacher.home;
  const { currentSlot, nextSlot, upcomingSlot, todaySlots } = teachingDay;
  const activeSlot = currentSlot ?? nextSlot;

  if (!hasSchedule) {
    return (
      <PanelText title={copy.noScheduleTitle} lead={copy.noScheduleBody} />
    );
  }

  if (!activeSlot) {
    const upcomingText = upcomingSlot
      ? copy.upcomingLesson
          .replace("{className}", upcomingSlot.className)
          .replace("{day}", dictionary.schedule.days[upcomingSlot.dayOfWeek])
          .replace("{time}", upcomingSlot.startTime)
      : undefined;

    return (
      <PanelText
        title={todaySlots.length > 0 ? copy.doneTitle : copy.freeTitle}
        lead={upcomingText}
      />
    );
  }

  const classHref = `/teacher/classes/${activeSlot.classSubjectId}`;
  const timing = currentSlot
    ? copy.nowUntil.replace("{time}", currentSlot.endTime)
    : copy.nextAt.replace("{time}", activeSlot.startTime);

  return (
    <>
      <PanelText
        lead={timing}
        title={`${activeSlot.className} ${activeSlot.subjectName}`}
        detail={activeSlot.room}
      >
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-4">
          <ButtonLink href={`${classHref}?tab=attendance`} variant="light">
            {copy.takeAttendance}
          </ButtonLink>

          <TextLink href={classHref}>{dictionary.teacher.openClass}</TextLink>
        </div>
      </PanelText>

      {currentSlot ? (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1 origin-left bg-brand-on-navy/80 transition-transform duration-1000"
          style={{ transform: `scaleX(${teachingDay.progress})` }}
        />
      ) : null}
    </>
  );
}

interface PanelTextProps {
  title: string;
  lead?: string;
  detail?: string | null;
  children?: ReactNode;
}

function PanelText({ title, lead, detail, children }: PanelTextProps) {
  return (
    <div className="hero-enter space-y-1.5">
      {lead ? <Copy tone="onNavy">{lead}</Copy> : null}

      <Headline tone="onNavy">{title}</Headline>

      {detail ? <Copy tone="onNavy">{detail}</Copy> : null}

      {children}
    </div>
  );
}
