"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  Badge,
  Button,
  Card,
  CardTitle,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  EmptyState,
  FilterPills,
  FormField,
  FormMessage,
  Input,
  InsetPanel,
  Kicker,
  Label,
  Mono,
  Muted,
  PageTitle,
  SectionTitle,
  Select,
} from "@/components/foundations";
import {
  createScheduleSlotAction,
  deleteScheduleSlotAction,
} from "@/features/schedule/actions";
import type { AdminSchedulePageData } from "@/features/schedule/types";
import { useLocale } from "@/lib/i18n/context";
import { SCHEDULE_DAYS, type ScheduleDayOfWeek } from "@/lib/schedule";

interface AdminScheduleViewProps {
  data: AdminSchedulePageData;
}

type DayFilter = "all" | ScheduleDayOfWeek;

export function AdminScheduleView({ data }: AdminScheduleViewProps) {
  const router = useRouter();
  const { dictionary } = useLocale();
  const copy = dictionary.schedule;

  const [selectedClassId, setSelectedClassId] = useState(
    data.classes[0]?.id ?? "",
  );
  const [selectedDayFilter, setSelectedDayFilter] = useState<DayFilter>("all");

  const activeClass =
    data.classes.find((classItem) => classItem.id === selectedClassId) ??
    data.classes[0] ??
    null;

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formClassSubjectId, setFormClassSubjectId] = useState(
    activeClass?.subjects[0]?.classSubjectId ?? "",
  );
  const [formDayOfWeek, setFormDayOfWeek] = useState<ScheduleDayOfWeek>(1);
  const [formStartTime, setFormStartTime] = useState("07:30");
  const [formEndTime, setFormEndTime] = useState("09:00");
  const [formRoom, setFormRoom] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSelectClass(nextClassId: string) {
    setSelectedClassId(nextClassId);
    const nextClass = data.classes.find(
      (classItem) => classItem.id === nextClassId,
    );
    setFormClassSubjectId(nextClass?.subjects[0]?.classSubjectId ?? "");
  }

  function handleOpenAddDialog(open: boolean) {
    setIsAddOpen(open);
    setErrorMessage(null);
    if (open && activeClass) {
      const currentMatchesClass = activeClass.subjects.some(
        (subjectItem) => subjectItem.classSubjectId === formClassSubjectId,
      );
      if (!currentMatchesClass) {
        setFormClassSubjectId(activeClass.subjects[0]?.classSubjectId ?? "");
      }
      if (selectedDayFilter !== "all") {
        setFormDayOfWeek(selectedDayFilter);
      }
    }
  }

  function handleCreateSlot(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!formClassSubjectId) {
      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      const result = await createScheduleSlotAction({
        classSubjectId: formClassSubjectId,
        dayOfWeek: formDayOfWeek,
        startTime: formStartTime,
        endTime: formEndTime,
        room: formRoom,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to add schedule slot.");

        return;
      }

      setFormRoom("");
      setIsAddOpen(false);
      router.refresh();
    });
  }

  function handleDeleteSlot(slotId: string) {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await deleteScheduleSlotAction(slotId);
      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to remove schedule slot.");

        return;
      }

      router.refresh();
    });
  }

  const classOptions = data.classes.map((classItem) => ({
    value: classItem.id,
    label: classItem.name,
  }));

  const dayFilterOptions: Array<{ value: DayFilter; label: string }> = [
    { value: "all", label: dictionary.common.all },
    ...SCHEDULE_DAYS.map((dayNumber) => ({
      value: dayNumber as DayFilter,
      label: copy.shortDays[dayNumber],
    })),
  ];

  const dayFormOptions: Array<{ value: ScheduleDayOfWeek; label: string }> =
    SCHEDULE_DAYS.map((dayNumber) => ({
      value: dayNumber,
      label: copy.shortDays[dayNumber],
    }));

  const classSlots = data.slots.filter(
    (slotItem) => slotItem.classId === activeClass?.id,
  );

  const visibleDays =
    selectedDayFilter === "all" ? SCHEDULE_DAYS : [selectedDayFilter];

  const groupedDays = visibleDays
    .map((dayNumber) => ({
      dayNumber,
      slots: classSlots.filter((slotItem) => slotItem.dayOfWeek === dayNumber),
    }))
    .filter(
      (groupItem) => selectedDayFilter !== "all" || groupItem.slots.length > 0,
    );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-default pb-5">
        <div className="space-y-1">
          <Kicker>{dictionary.admin.kicker}</Kicker>
          <PageTitle>{copy.pageTitle}</PageTitle>
          <Muted>{data.academicYearName}</Muted>
        </div>

        <Dialog open={isAddOpen} onOpenChange={handleOpenAddDialog}>
          <DialogTrigger asChild>
            <Button
              variant="accent"
              size="sm"
              disabled={!activeClass || activeClass.subjects.length === 0}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{copy.addSlotButton}</span>
            </Button>
          </DialogTrigger>

          <DialogContent
            title={`${copy.addSlotButton}${activeClass ? ` · ${activeClass.name}` : ""}`}
            closeLabel={dictionary.common.close}
          >
            <form onSubmit={handleCreateSlot} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="block">{copy.dayLabel}</Label>

                <FilterPills
                  contained
                  options={dayFormOptions}
                  value={formDayOfWeek}
                  onChange={setFormDayOfWeek}
                />
              </div>

              <FormField
                id="schedule-subject-select"
                label={copy.subjectTeacherLabel}
              >
                <Select
                  id="schedule-subject-select"
                  value={formClassSubjectId}
                  onChange={(event) =>
                    setFormClassSubjectId(event.target.value)
                  }
                >
                  {(activeClass?.subjects ?? []).map((subjectItem) => (
                    <option
                      key={subjectItem.classSubjectId}
                      value={subjectItem.classSubjectId}
                    >
                      {subjectItem.subjectName} ({subjectItem.subjectCode}) —{" "}
                      {subjectItem.teacherName}
                    </option>
                  ))}
                </Select>
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField id="schedule-start-time" label={copy.startTimeLabel}>
                  <Input
                    id="schedule-start-time"
                    type="time"
                    required
                    value={formStartTime}
                    onChange={(event) => setFormStartTime(event.target.value)}
                  />
                </FormField>

                <FormField id="schedule-end-time" label={copy.endTimeLabel}>
                  <Input
                    id="schedule-end-time"
                    type="time"
                    required
                    value={formEndTime}
                    onChange={(event) => setFormEndTime(event.target.value)}
                  />
                </FormField>
              </div>

              <FormField id="schedule-room" label={copy.roomLabel}>
                <Input
                  id="schedule-room"
                  value={formRoom}
                  onChange={(event) => setFormRoom(event.target.value)}
                  placeholder={copy.roomPlaceholder}
                />
              </FormField>

              {errorMessage ? (
                <FormMessage tone="error">{errorMessage}</FormMessage>
              ) : null}

              <div className="flex justify-end gap-2 pt-1">
                <DialogClose asChild>
                  <Button variant="secondary" size="sm">
                    {dictionary.common.cancel}
                  </Button>
                </DialogClose>

                <Button
                  type="submit"
                  variant="accent"
                  size="sm"
                  disabled={isPending}
                >
                  {isPending
                    ? dictionary.common.loading
                    : dictionary.common.save}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </header>

      {errorMessage && !isAddOpen ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}

      {data.classes.length === 0 ? (
        <EmptyState
          title={copy.emptyDayTitle}
          description={dictionary.common.noData}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <FilterPills
              contained
              options={classOptions}
              value={activeClass?.id ?? ""}
              onChange={handleSelectClass}
            />

            <FilterPills
              contained
              options={dayFilterOptions}
              value={selectedDayFilter}
              onChange={setSelectedDayFilter}
            />
          </div>

          {activeClass && activeClass.subjects.length === 0 ? (
            <EmptyState
              title={copy.emptyDayTitle}
              description={copy.noMappedSubjectsHint}
            />
          ) : groupedDays.length === 0 ? (
            <EmptyState
              title={copy.emptyDayTitle}
              description={copy.emptyDayDescription}
            />
          ) : (
            <div className="space-y-4">
              {groupedDays.map((dayGroup) => (
                <Card key={dayGroup.dayNumber} className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <SectionTitle size="sm">
                      {copy.days[dayGroup.dayNumber]}
                    </SectionTitle>

                    <Badge tone="neutral" mono>
                      {dayGroup.slots.length}
                    </Badge>
                  </div>

                  {dayGroup.slots.length === 0 ? (
                    <Muted size="sm">{copy.emptyDayDescription}</Muted>
                  ) : (
                    <div className="space-y-2">
                      {dayGroup.slots.map((slotItem) => (
                        <InsetPanel
                          key={slotItem.id}
                          className="flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="flex min-w-0 flex-wrap items-center gap-3">
                            <Badge tone="blue" mono>
                              {slotItem.startTime} - {slotItem.endTime}
                            </Badge>

                            <div className="min-w-0 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <CardTitle size="sm">
                                  {slotItem.subjectName}
                                </CardTitle>

                                <Mono>{slotItem.subjectCode}</Mono>
                              </div>

                              <Muted size="sm">
                                {slotItem.teacherName}
                                {slotItem.room ? ` · ${slotItem.room}` : ""}
                              </Muted>
                            </div>
                          </div>

                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isPending}
                            aria-label={dictionary.admin.removeAction}
                            onClick={() => handleDeleteSlot(slotItem.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">
                              {dictionary.admin.removeAction}
                            </span>
                          </Button>
                        </InsetPanel>
                      ))}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
