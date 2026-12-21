"use client";

import { SchoolAnnouncementsBanner } from "@/components/announcements/SchoolAnnouncementsBanner";
import { StudentAttendanceCard } from "@/components/attendance/StudentAttendanceCard";
import {
  Badge,
  Card,
  CardLink,
  CardTitle,
  EmptyState,
  getRotatedAccent,
  Kicker,
  Mono,
  Muted,
  PageContainer,
  PageTitle,
  SectionTitle,
} from "@/components/foundations";
import { WeeklyScheduleCard } from "@/components/schedule/WeeklyScheduleCard";
import type { SchoolAnnouncementItem } from "@/features/announcements/types";
import type { StudentPersonalAttendanceSummary } from "@/features/attendance/types";
import type { StudentExamListItem } from "@/features/exams/types";
import type { ScheduleSlotItem } from "@/features/schedule/types";
import type { StudentClassOverview } from "@/features/student/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { isDateOverdue, useClientNowMs } from "@/lib/use-client-now";

interface StudentClassViewProps {
  overview: StudentClassOverview;
  announcements?: SchoolAnnouncementItem[];
  scheduleSlots?: ScheduleSlotItem[];
  attendanceSummary?: StudentPersonalAttendanceSummary;
  activeExams?: StudentExamListItem[];
}

export function StudentClassView({
  overview,
  announcements = [],
  scheduleSlots = [],
  attendanceSummary,
  activeExams = [],
}: StudentClassViewProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.student;
  const nowMs = useClientNowMs();

  return (
    <PageContainer className="space-y-6">
      <header className="flex items-start justify-between gap-3">
        <div className="space-y-0.5">
          <Kicker>{copy.homeroomKicker}</Kicker>
          <PageTitle>
            {copy.navClass} {overview.className}
          </PageTitle>
          <Muted>
            {overview.studentName}
            {overview.homeroomTeacherName
              ? ` · ${copy.homeroomLabel}: ${overview.homeroomTeacherName}`
              : ""}
          </Muted>
        </div>

        <Badge tone="neutral" mono className="shrink-0">
          NIS {overview.studentUsername}
        </Badge>
      </header>

      <SchoolAnnouncementsBanner announcements={announcements} />

      {activeExams.length > 0 ? (
        <section>
          <Card accentTone="orange" accentEdge="left" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <SectionTitle size="sm">
                {dictionary.exams.activeExamsHomeTitle}
              </SectionTitle>
              <Badge tone="orange" mono>
                {activeExams.length}
              </Badge>
            </div>

            <div className="space-y-2">
              {activeExams.map((examItem) => (
                <CardLink
                  key={examItem.examId}
                  href={`/student/exams/${examItem.examId}`}
                  variant="inset"
                  className="flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <CardTitle size="sm" className="truncate">
                      {examItem.title}
                    </CardTitle>
                    <Muted size="sm" className="truncate">
                      {examItem.subjectName} · {examItem.durationMinutes}{" "}
                      {dictionary.exams.minutesUnit}
                    </Muted>
                  </div>

                  <Badge
                    tone={examItem.status === "locked" ? "danger" : "orange"}
                    className="shrink-0"
                  >
                    {examItem.status === "locked"
                      ? dictionary.exams.statusLocked
                      : examItem.status === "in_progress"
                        ? dictionary.exams.resumeExamAction
                        : dictionary.exams.startExamAction}
                  </Badge>
                </CardLink>
              ))}
            </div>
          </Card>
        </section>
      ) : null}

      <WeeklyScheduleCard role="student" slots={scheduleSlots} />

      {attendanceSummary ? (
        <StudentAttendanceCard summary={attendanceSummary} />
      ) : null}

      <section>
        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <SectionTitle size="sm">{copy.dueSoon}</SectionTitle>

            <Badge
              tone={overview.upcomingTasks.length > 0 ? "orange" : "green"}
            >
              {overview.upcomingTasks.length > 0
                ? `${overview.upcomingTasks.length} ${copy.pendingCount}`
                : copy.allDone}
            </Badge>
          </div>

          {overview.upcomingTasks.length === 0 ? (
            <Muted>{copy.emptyTasksDescription}</Muted>
          ) : (
            <div className="space-y-2">
              {overview.upcomingTasks.map((task) => {
                const dueLabel =
                  formatShortDateTime(task.dueAt, locale) ?? copy.noDueDate;
                const isOverdue = isDateOverdue(task.dueAt, nowMs);

                return (
                  <CardLink
                    key={task.assignmentId}
                    href={`/student/assignments/${task.assignmentId}`}
                    variant="inset"
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <CardTitle size="sm" className="truncate">
                        {task.title}
                      </CardTitle>
                      <Muted size="sm" className="truncate">
                        {task.subjectName} · {dueLabel}
                      </Muted>
                    </div>

                    <Badge
                      tone={isOverdue ? "danger" : "orange"}
                      className="shrink-0"
                    >
                      {isOverdue ? copy.overdue : dictionary.common.open}
                    </Badge>
                  </CardLink>
                );
              })}
            </div>
          )}
        </Card>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <SectionTitle>{copy.yourSubjects}</SectionTitle>
          <Mono>
            {overview.subjects.length} {copy.subjectsCount}
          </Mono>
        </div>

        {overview.subjects.length === 0 ? (
          <EmptyState
            title={copy.yourSubjects}
            description={dictionary.common.noData}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {overview.subjects.map((subject, index) => (
              <CardLink
                key={subject.classSubjectId}
                href={`/student/subjects/${subject.classSubjectId}`}
                accentTone={getRotatedAccent(index)}
                accentEdge="left"
                className="flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <Mono>{subject.subjectCode}</Mono>
                  <CardTitle className="truncate">
                    {subject.subjectName}
                  </CardTitle>
                  <Muted size="sm" className="truncate">
                    {subject.teacherName}
                  </Muted>
                </div>

                <div className="shrink-0">
                  {subject.pendingCount > 0 ? (
                    <Badge tone="orange">
                      {subject.pendingCount} {copy.pendingCount}
                    </Badge>
                  ) : (
                    <Badge tone="green">{copy.allDone}</Badge>
                  )}
                </div>
              </CardLink>
            ))}
          </div>
        )}
      </section>
    </PageContainer>
  );
}
