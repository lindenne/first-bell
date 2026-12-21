"use client";

import { Megaphone } from "lucide-react";
import { useState } from "react";
import {
  BackLink,
  Badge,
  Body,
  Card,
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
import { PostCommentsButton } from "@/components/comments/PostCommentsButton";
import { AttachmentList } from "@/components/media/AttachmentList";
import { VideoEmbed } from "@/components/media/VideoEmbed";
import type { StudentExamListItem } from "@/features/exams/types";
import type {
  StudentAssignmentStatus,
  StudentSubjectDetail,
} from "@/features/student/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { isDateOverdue, useClientNowMs } from "@/lib/use-client-now";

interface StudentSubjectViewProps {
  detail: StudentSubjectDetail;
  exams?: StudentExamListItem[];
}

type AssignmentStatusFilter = "all" | StudentAssignmentStatus;

export function StudentSubjectView({
  detail,
  exams = [],
}: StudentSubjectViewProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.student;
  const nowMs = useClientNowMs();
  const [assignmentFilter, setAssignmentFilter] =
    useState<AssignmentStatusFilter>("all");
  const [assignmentSearch, setAssignmentSearch] = useState("");
  const [materialTypeFilter, setMaterialTypeFilter] = useState<
    "all" | "material" | "announcement"
  >("all");
  const [materialSearch, setMaterialSearch] = useState("");

  const latestAnnouncement =
    detail.posts.find((postItem) => postItem.type === "announcement") ?? null;

  const gradedAssignments = detail.assignments.filter(
    (item) => item.status === "graded" && item.score !== null,
  );
  const studentAverage =
    gradedAssignments.length > 0
      ? gradedAssignments.reduce(
          (runningSum, item) => runningSum + (item.score ?? 0),
          0,
        ) / gradedAssignments.length
      : null;

  const statusOptions: Array<{
    value: AssignmentStatusFilter;
    label: string;
  }> = [
    { value: "all", label: `${dictionary.common.all} (${detail.assignments.length})` },
    {
      value: "pending",
      label: `${copy.pendingTab} (${detail.assignments.filter((item) => item.status === "pending").length})`,
    },
    {
      value: "submitted",
      label: `${copy.submitted} (${detail.assignments.filter((item) => item.status === "submitted").length})`,
    },
    {
      value: "graded",
      label: `${copy.graded} (${detail.assignments.filter((item) => item.status === "graded").length})`,
    },
  ];

  const normalizedAssignmentQuery = assignmentSearch.trim().toLowerCase();
  const filteredAssignments = detail.assignments.filter((assignment) => {
    const matchesStatus =
      assignmentFilter === "all" || assignment.status === assignmentFilter;
    const matchesSearch =
      normalizedAssignmentQuery.length === 0 ||
      assignment.title.toLowerCase().includes(normalizedAssignmentQuery);

    return matchesStatus && matchesSearch;
  });

  const materialTypeOptions: Array<{
    value: "all" | "material" | "announcement";
    label: string;
  }> = [
    { value: "all", label: `${dictionary.common.all} (${detail.posts.length})` },
    {
      value: "material",
      label: `${copy.materialLabel} (${detail.posts.filter((item) => item.type === "material").length})`,
    },
    {
      value: "announcement",
      label: `${copy.announcementLabel} (${detail.posts.filter((item) => item.type === "announcement").length})`,
    },
  ];

  const normalizedMaterialQuery = materialSearch.trim().toLowerCase();
  const filteredPosts = detail.posts.filter((post) => {
    const matchesType =
      materialTypeFilter === "all" || post.type === materialTypeFilter;
    const matchesQuery =
      normalizedMaterialQuery.length === 0 ||
      post.title.toLowerCase().includes(normalizedMaterialQuery) ||
      post.content.toLowerCase().includes(normalizedMaterialQuery);

    return matchesType && matchesQuery;
  });

  return (
    <PageContainer className="space-y-6">
      <div className="space-y-3">
        <BackLink href="/student">
          {copy.backToClass} {detail.className}
        </BackLink>

        <header className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-0.5">
            <Mono>
              {detail.className} · {detail.subjectCode}
            </Mono>
            <PageTitle>{detail.subjectName}</PageTitle>
            <Muted>{detail.teacherName}</Muted>
          </div>

          {studentAverage !== null ? (
            <Badge tone="green" mono>
              {dictionary.teacher.averageColumn}: {studentAverage.toFixed(1)}
            </Badge>
          ) : null}
        </header>
      </div>

      {latestAnnouncement ? (
        <Card accentTone="blue" accentEdge="left" className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Megaphone className="h-3.5 w-3.5 text-accent-blue" />
              <Badge tone="blue">{copy.announcementLabel}</Badge>
            </div>

            <Mono>
              {formatShortDateTime(latestAnnouncement.createdAt, locale)}
            </Mono>
          </div>

          <CardTitle size="sm">{latestAnnouncement.title}</CardTitle>
          <Body size="sm">{latestAnnouncement.content}</Body>
        </Card>
      ) : null}

      <Tabs defaultValue="assignments">
        <TabsList>
          <TabsTrigger value="assignments">
            {copy.assignmentsTab} ({detail.assignments.length})
          </TabsTrigger>

          <TabsTrigger value="materials">
            {copy.materialsTab} ({detail.posts.length})
          </TabsTrigger>

          <TabsTrigger value="exams">
            {dictionary.exams.tabLabel} ({exams.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="assignments" className="space-y-4">
          {detail.assignments.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <FilterPills
                contained
                options={statusOptions}
                value={assignmentFilter}
                onChange={setAssignmentFilter}
              />

              <Input
                type="search"
                compact
                value={assignmentSearch}
                onChange={(event) => setAssignmentSearch(event.target.value)}
                placeholder={copy.searchAssignmentsPlaceholder}
                className="w-full sm:w-64"
              />
            </div>
          ) : null}

          {filteredAssignments.length === 0 ? (
            <EmptyState
              title={copy.emptyTasksTitle}
              description={
                detail.assignments.length > 0
                  ? copy.noMatchingAssignments
                  : copy.emptyTasksDescription
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredAssignments.map((assignment) => {
                const dueLabel =
                  formatShortDateTime(assignment.dueAt, locale) ??
                  copy.noDueDate;
                const isOverdue =
                  assignment.status === "pending" &&
                  isDateOverdue(assignment.dueAt, nowMs);

                return (
                  <CardLink
                    key={assignment.assignmentId}
                    href={`/student/assignments/${assignment.assignmentId}`}
                    className="flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <CardTitle>{assignment.title}</CardTitle>
                      <Muted size="sm">
                        {copy.dueLabel}: {dueLabel}
                      </Muted>
                    </div>

                    <div className="shrink-0">
                      {assignment.status === "graded" ? (
                        <Badge tone="green">
                          {assignment.score} / {assignment.maxScore}
                        </Badge>
                      ) : assignment.status === "submitted" ? (
                        <Badge tone="blue">{copy.submitted}</Badge>
                      ) : isOverdue ? (
                        <Badge tone="danger">{copy.overdue}</Badge>
                      ) : (
                        <Badge tone="orange">{copy.notTurnedIn}</Badge>
                      )}
                    </div>
                  </CardLink>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="materials" className="space-y-4">
          {detail.posts.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <FilterPills
                contained
                options={materialTypeOptions}
                value={materialTypeFilter}
                onChange={setMaterialTypeFilter}
              />

              <Input
                type="search"
                compact
                value={materialSearch}
                onChange={(event) => setMaterialSearch(event.target.value)}
                placeholder={copy.searchMaterialsPlaceholder}
                className="w-full sm:w-64"
              />
            </div>
          ) : null}

          {filteredPosts.length === 0 ? (
            <EmptyState
              title={copy.emptyMaterialsTitle}
              description={
                detail.posts.length > 0
                  ? copy.noMatchingMaterials
                  : copy.emptyMaterialsDescription
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredPosts.map((post) => {
                const postedAt = formatShortDateTime(post.createdAt, locale);

                return (
                  <Card key={post.id} className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        tone={post.type === "material" ? "blue" : "neutral"}
                      >
                        {post.type === "material"
                          ? copy.materialLabel
                          : copy.announcementLabel}
                      </Badge>

                      {postedAt ? <Mono>{postedAt}</Mono> : null}
                    </div>

                    <CardTitle>{post.title}</CardTitle>
                    <Body>{post.content}</Body>

                    {post.videoUrl ? (
                      <div className="pt-1">
                        <VideoEmbed url={post.videoUrl} title={post.title} />
                      </div>
                    ) : null}

                    {post.attachments.length > 0 ? (
                      <div className="pt-1">
                        <AttachmentList attachments={post.attachments} />
                      </div>
                    ) : null}

                    <div className="flex justify-end border-t border-border-default pt-2.5">
                      <PostCommentsButton
                        postId={post.id}
                        postTitle={post.title}
                        initialCount={post.commentCount}
                      />
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="exams" className="space-y-3">
          {exams.length === 0 ? (
            <EmptyState
              title={dictionary.exams.noExamsTitle}
              description={dictionary.exams.noExamsDescription}
            />
          ) : (
            exams.map((examItem) => (
              <CardLink
                key={examItem.examId}
                href={`/student/exams/${examItem.examId}`}
                className="flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <CardTitle size="sm">{examItem.title}</CardTitle>
                  <Mono>
                    {examItem.questionCount}{" "}
                    {dictionary.exams.questionsCountLabel} ·{" "}
                    {examItem.durationMinutes} {dictionary.exams.minutesUnit}
                  </Mono>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {examItem.status === "graded" && examItem.score !== null ? (
                    <Badge tone="green" mono>
                      {examItem.score} / 100
                    </Badge>
                  ) : examItem.status === "locked" ? (
                    <Badge tone="danger">
                      {dictionary.exams.statusLocked}
                    </Badge>
                  ) : examItem.status === "pending_review" ? (
                    <Badge tone="blue">
                      {dictionary.exams.statusPendingReview}
                    </Badge>
                  ) : examItem.status === "in_progress" ? (
                    <Badge tone="orange">
                      {dictionary.exams.resumeExamAction}
                    </Badge>
                  ) : (
                    <Badge tone="orange">
                      {dictionary.exams.startExamAction}
                    </Badge>
                  )}
                </div>
              </CardLink>
            ))
          )}
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
