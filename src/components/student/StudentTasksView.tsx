"use client";

import { useState } from "react";
import {
  Badge,
  CardLink,
  CardTitle,
  EmptyState,
  FilterPills,
  Input,
  Mono,
  Muted,
  PageContainer,
  PageTitle,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/foundations";
import type { StudentTaskSummary } from "@/features/student/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { isDateOverdue, useClientNowMs } from "@/lib/use-client-now";

interface StudentTasksViewProps {
  tasks: StudentTaskSummary[];
}

export function StudentTasksView({ tasks }: StudentTasksViewProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.student;
  const nowMs = useClientNowMs();
  const [selectedSubjectCode, setSelectedSubjectCode] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const uniqueSubjects = Array.from(
    new Map(
      tasks.map((task) => [task.subjectCode, task.subjectName]),
    ).entries(),
  );

  const subjectOptions: Array<{ value: string; label: string }> = [
    { value: "all", label: dictionary.common.all },
    ...uniqueSubjects.map(([subjectCode]) => ({
      value: subjectCode,
      label: subjectCode,
    })),
  ];

  const normalizedQuery = searchQuery.trim().toLowerCase();

  function matchesFilters(task: StudentTaskSummary): boolean {
    const matchesSubject =
      selectedSubjectCode === "all" ||
      task.subjectCode === selectedSubjectCode;
    const matchesSearch =
      normalizedQuery.length === 0 ||
      task.title.toLowerCase().includes(normalizedQuery) ||
      task.subjectName.toLowerCase().includes(normalizedQuery);

    return matchesSubject && matchesSearch;
  }

  const pendingTasks = tasks
    .filter((task) => task.status === "pending" && matchesFilters(task))
    .sort((firstTask, secondTask) => {
      const firstTime = firstTask.dueAt ? firstTask.dueAt.getTime() : Infinity;
      const secondTime = secondTask.dueAt
        ? secondTask.dueAt.getTime()
        : Infinity;

      return firstTime - secondTime;
    });

  const completedTasks = tasks.filter(
    (task) => task.status !== "pending" && matchesFilters(task),
  );

  function renderTaskCard(task: StudentTaskSummary) {
    const dueLabel = formatShortDateTime(task.dueAt, locale) ?? copy.noDueDate;
    const isOverdue =
      task.status === "pending" && isDateOverdue(task.dueAt, nowMs);

    return (
      <CardLink
        key={task.assignmentId}
        href={`/student/assignments/${task.assignmentId}`}
        className="flex items-start justify-between gap-3"
      >
        <div className="min-w-0 space-y-1">
          <Mono>{task.subjectName}</Mono>
          <CardTitle size="sm">{task.title}</CardTitle>
          <Muted size="sm">
            {copy.dueLabel}: {dueLabel}
          </Muted>
        </div>

        <div className="shrink-0">
          {task.status === "graded" ? (
            <Badge tone="green">
              {task.score} / {task.maxScore}
            </Badge>
          ) : task.status === "submitted" ? (
            <Badge tone="blue">{copy.submitted}</Badge>
          ) : isOverdue ? (
            <Badge tone="danger">{copy.overdue}</Badge>
          ) : (
            <Badge tone="orange">{copy.notTurnedIn}</Badge>
          )}
        </div>
      </CardLink>
    );
  }

  return (
    <PageContainer className="space-y-6">
      <header className="space-y-1">
        <PageTitle>{copy.tasksPageTitle}</PageTitle>
        <Muted>{copy.tasksPageSubtitle}</Muted>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterPills
          contained
          options={subjectOptions}
          value={selectedSubjectCode}
          onChange={setSelectedSubjectCode}
        />

        <Input
          type="search"
          compact
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder={copy.searchAssignmentsPlaceholder}
          className="w-full sm:w-64"
        />
      </div>

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">
            {copy.pendingTab} ({pendingTasks.length})
          </TabsTrigger>

          <TabsTrigger value="completed">
            {copy.completedTab} ({completedTasks.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending">
          {pendingTasks.length === 0 ? (
            <EmptyState
              title={copy.emptyTasksTitle}
              description={
                normalizedQuery || selectedSubjectCode !== "all"
                  ? copy.noMatchingAssignments
                  : copy.emptyTasksDescription
              }
            />
          ) : (
            <div className="space-y-3">{pendingTasks.map(renderTaskCard)}</div>
          )}
        </TabsContent>

        <TabsContent value="completed">
          {completedTasks.length === 0 ? (
            <EmptyState
              title={copy.emptyTasksTitle}
              description={
                normalizedQuery || selectedSubjectCode !== "all"
                  ? copy.noMatchingAssignments
                  : copy.emptyTasksDescription
              }
            />
          ) : (
            <div className="space-y-3">{completedTasks.map(renderTaskCard)}</div>
          )}
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
