"use client";

import { ButtonLink, TextLink } from "@/components/foundations";
import {
  getLessonDetail,
  getLessonHref,
  getLessonName,
} from "@/features/schedule/lesson-view";
import type { LessonAudience, TeachingDay } from "@/features/schedule/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { PanelText, WallPanel } from "./WallPanel";

interface LessonPanelProps {
  audience: LessonAudience;
  teachingDay: TeachingDay | null;
  hasSchedule: boolean;
}

/** Puts the lesson that matters right now on the school wall. */
export function LessonPanel({
  audience,
  teachingDay,
  hasSchedule,
}: LessonPanelProps) {
  return (
    <WallPanel progress={teachingDay?.currentSlot ? teachingDay.progress : null}>
      {teachingDay ? (
        <LessonSummary
          audience={audience}
          teachingDay={teachingDay}
          hasSchedule={hasSchedule}
        />
      ) : null}
    </WallPanel>
  );
}

interface LessonSummaryProps extends LessonPanelProps {
  teachingDay: TeachingDay;
}

function LessonSummary({
  audience,
  teachingDay,
  hasSchedule,
}: LessonSummaryProps) {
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
      ? fillCopy(copy.upcomingLesson, {
          lesson:
            audience === "teacher"
              ? upcomingSlot.className
              : upcomingSlot.subjectName,
          day: dictionary.schedule.days[upcomingSlot.dayOfWeek],
          time: upcomingSlot.startTime,
        })
      : undefined;

    return (
      <PanelText
        title={todaySlots.length > 0 ? copy.doneTitle : copy.freeTitle}
        lead={upcomingText}
      />
    );
  }

  const lessonHref = getLessonHref(activeSlot, audience);
  const timing = currentSlot
    ? fillCopy(copy.nowUntil, { time: currentSlot.endTime })
    : fillCopy(copy.nextAt, { time: activeSlot.startTime });

  return (
    <PanelText
      lead={timing}
      title={getLessonName(activeSlot, audience)}
      detail={getLessonDetail(activeSlot, audience)}
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-4">
        {audience === "teacher" ? (
          <>
            <ButtonLink href={`${lessonHref}?tab=attendance`} variant="light">
              {copy.takeAttendance}
            </ButtonLink>

            <TextLink href={lessonHref}>{dictionary.teacher.openClass}</TextLink>
          </>
        ) : (
          <ButtonLink href={lessonHref} variant="light">
            {dictionary.student.home.openSubject}
          </ButtonLink>
        )}
      </div>
    </PanelText>
  );
}
