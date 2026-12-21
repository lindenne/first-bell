"use client";

import { Calendar, ChevronRight } from "lucide-react";
import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  CardLink,
  CardTitle,
  Dialog,
  DialogContent,
  Divider,
  FilterPills,
  Muted,
  SectionTitle,
} from "@/components/foundations";
import type { ScheduleSlotItem } from "@/features/schedule/types";
import { useLocale } from "@/lib/i18n/context";
import { SCHEDULE_DAYS, type ScheduleDayOfWeek } from "@/lib/schedule";
import { useClientNowMs } from "@/lib/use-client-now";

interface WeeklyScheduleCardProps {
  role: "student" | "teacher";
  slots: ScheduleSlotItem[];
}

export function WeeklyScheduleCard({ role, slots }: WeeklyScheduleCardProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.schedule;
  const nowMs = useClientNowMs();

  const [isWeeklyOpen, setIsWeeklyOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState<ScheduleDayOfWeek | null>(null);

  if (slots.length === 0) {
    return null;
  }

  const rawJsDay = nowMs === null ? null : new Date(nowMs).getDay();
  const todayScheduleDay: ScheduleDayOfWeek | null =
    rawJsDay !== null && rawJsDay >= 1 && rawJsDay <= 6
      ? (rawJsDay as ScheduleDayOfWeek)
      : null;

  const activeDialogDay: ScheduleDayOfWeek =
    selectedDay ?? todayScheduleDay ?? 1;

  const todaySlots =
    todayScheduleDay !== null
      ? slots.filter((slotItem) => slotItem.dayOfWeek === todayScheduleDay)
      : [];

  const dialogDaySlots = slots.filter(
    (slotItem) => slotItem.dayOfWeek === activeDialogDay,
  );

  const dayOptions: Array<{ value: ScheduleDayOfWeek; label: string }> =
    SCHEDULE_DAYS.map((dayNumber) => ({
      value: dayNumber,
      label: copy.shortDays[dayNumber],
    }));

  function renderSlotLink(slotItem: ScheduleSlotItem) {
    const targetHref =
      role === "student"
        ? `/student/subjects/${slotItem.classSubjectId}`
        : `/teacher/classes/${slotItem.classSubjectId}`;

    const primaryTitle =
      role === "student"
        ? slotItem.subjectName
        : `${slotItem.className} — ${slotItem.subjectName}`;

    const secondaryLine =
      role === "student"
        ? `${slotItem.teacherName}${slotItem.room ? ` · ${slotItem.room}` : ""}`
        : (slotItem.room ?? slotItem.subjectCode);

    return (
      <CardLink
        key={slotItem.id}
        href={targetHref}
        variant="inset"
        onClick={() => setIsWeeklyOpen(false)}
        className="flex items-center justify-between gap-3"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2.5 sm:gap-3">
          <Badge tone="green" mono className="shrink-0">
            {slotItem.startTime} - {slotItem.endTime}
          </Badge>

          <div className="min-w-0">
            <CardTitle size="sm" className="truncate">
              {primaryTitle}
            </CardTitle>

            <Muted size="sm" className="truncate">
              {secondaryLine}
            </Muted>
          </div>
        </div>

        <ChevronRight className="h-4 w-4 shrink-0 text-ink-secondary" />
      </CardLink>
    );
  }

  return (
    <section>
      <Card accentTone="green" accentEdge="left" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-accent-green" />

            <SectionTitle size="sm">
              {role === "student"
                ? copy.todayStudentTitle
                : copy.todayTeacherTitle}
            </SectionTitle>

            {todayScheduleDay !== null ? (
              <Badge tone="neutral">{copy.days[todayScheduleDay]}</Badge>
            ) : null}
          </div>

          <Button
            size="sm"
            variant="ghost"
            onClick={() => setIsWeeklyOpen(true)}
          >
            <span>{copy.weeklyButton}</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        {todaySlots.length === 0 ? (
          <Muted size="sm">{copy.noClassesToday}</Muted>
        ) : (
          <div className="space-y-2">{todaySlots.map(renderSlotLink)}</div>
        )}
      </Card>

      <Dialog open={isWeeklyOpen} onOpenChange={setIsWeeklyOpen}>
        <DialogContent
          size="lg"
          title={copy.weeklyDialogTitle}
          closeLabel={dictionary.common.close}
        >
          <div className="space-y-4">
            <FilterPills
              contained
              options={dayOptions}
              value={activeDialogDay}
              onChange={setSelectedDay}
            />

            <Divider />

            {dialogDaySlots.length === 0 ? (
              <Muted size="sm">{copy.emptyDayDescription}</Muted>
            ) : (
              <div className="max-h-[55vh] space-y-2 overflow-y-auto pr-1">
                {dialogDaySlots.map(renderSlotLink)}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
