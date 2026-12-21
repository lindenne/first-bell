"use client";

import {
  Caption,
  Copy,
  PageContainer,
  PageHeader,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/foundations";
import { PostList } from "@/components/classwork/PostList";
import type { StudentExamListItem } from "@/features/exams/types";
import { getAveragePercent } from "@/features/grading/average";
import type { StudentSubjectDetail } from "@/features/student/types";
import { formatShortDate, getDaysUntil } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { useClientClock } from "@/lib/use-client-clock";
import { ExamGroups } from "./work/ExamGroups";
import { TaskList } from "./work/TaskList";

interface StudentSubjectProps {
  detail: StudentSubjectDetail;
  exams: StudentExamListItem[];
}

const NEWS_DAYS = 7;

export function StudentSubject({ detail, exams }: StudentSubjectProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.student;
  const now = useClientClock();

  const average = getAveragePercent(detail.assignments);
  // Older announcements are no longer news. They stay under materials.
  const recentAnnouncement = detail.posts.find(
    (post) =>
      post.type === "announcement" &&
      now !== null &&
      getDaysUntil(post.createdAt, now) >= -NEWS_DAYS,
  );

  return (
    <PageContainer className="space-y-6">
      <PageHeader
        title={detail.subjectName}
        parentHref="/student"
        parentLabel={copy.home.today}
        meta={
          average === null
            ? detail.teacherName
            : fillCopy(copy.work.teacherAndAverage, {
                teacher: detail.teacherName,
                average: average.toFixed(1),
              })
        }
      />

      {recentAnnouncement ? (
        <section className="space-y-1 border-y border-border-default py-4">
          <Caption className="block">
            {copy.announcementLabel},{" "}
            {formatShortDate(recentAnnouncement.createdAt, locale)}
          </Caption>

          <Copy tone="primary" className="wrap-break-word">
            {recentAnnouncement.title}
          </Copy>

          <Caption className="line-clamp-3 whitespace-pre-wrap wrap-break-word">
            {recentAnnouncement.content}
          </Caption>
        </section>
      ) : null}

      <Tabs defaultValue="assignments">
        <TabsList plain>
          <TabsTrigger plain value="assignments">
            {copy.assignmentsTab} {detail.assignments.length}
          </TabsTrigger>

          <TabsTrigger plain value="materials">
            {copy.materialsTab} {detail.posts.length}
          </TabsTrigger>

          <TabsTrigger plain value="exams">
            {dictionary.exams.tabLabel} {exams.length}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="assignments">
          <TaskList tasks={detail.assignments} now={now} showSubject={false} />
        </TabsContent>

        <TabsContent value="materials" className="pt-4">
          <PostList posts={detail.posts} emptyText={copy.work.noMaterials} />
        </TabsContent>

        <TabsContent value="exams" className="pt-4">
          <ExamGroups exams={exams} now={now} showSubject={false} />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
