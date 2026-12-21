"use client";

import {
  PageContainer,
  PageHeader,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/foundations";
import type { StudentExamListItem } from "@/features/exams/types";
import type {
  StudentTasksTab,
  StudentTaskSummary,
} from "@/features/student/types";
import { groupExams } from "@/features/student/work";
import { useLocale } from "@/lib/i18n/context";
import { useClientClock } from "@/lib/use-client-clock";
import { ExamGroups } from "./work/ExamGroups";
import { TaskList } from "./work/TaskList";

interface StudentTasksProps {
  tasks: StudentTaskSummary[];
  exams: StudentExamListItem[];
  initialTab?: StudentTasksTab;
}

export function StudentTasks({
  tasks,
  exams,
  initialTab = "tasks",
}: StudentTasksProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.student;
  const now = useClientClock();
  const openExamCount = now ? groupExams(exams, now).open.length : 0;

  return (
    <PageContainer className="space-y-6">
      <PageHeader title={copy.work.pageTitle} />

      <Tabs defaultValue={initialTab}>
        <TabsList plain>
          <TabsTrigger plain value="tasks">
            {copy.assignmentsTab}
          </TabsTrigger>

          <TabsTrigger plain value="exams">
            {dictionary.exams.tabLabel} {openExamCount || null}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tasks">
          <TaskList tasks={tasks} now={now} />
        </TabsContent>

        <TabsContent value="exams" className="pt-4">
          <ExamGroups exams={exams} now={now} />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
