import { Suspense } from "react";
import { RouteLoading } from "@/components/foundations";
import { StudentTasks } from "@/components/student/StudentTasks";
import { getStudentExams } from "@/features/exams/queries";
import { getStudentAllTasks } from "@/features/student/queries";
import { STUDENT_TASKS_TABS } from "@/features/student/types";
import { requireRole } from "@/lib/auth";

async function StudentTasksContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ tab?: string | string[] }>;
}) {
  const [{ tab }, studentUser] = await Promise.all([
    searchParamsPromise,
    requireRole("student"),
  ]);
  const [tasks, exams] = await Promise.all([
    getStudentAllTasks(studentUser.id),
    getStudentExams(studentUser.id),
  ]);

  const initialTab = STUDENT_TASKS_TABS.find((tabName) => tabName === tab);

  // The key lets a link to the other tab win over the one that was open before.
  return (
    <StudentTasks
      key={initialTab}
      tasks={tasks}
      exams={exams}
      initialTab={initialTab}
    />
  );
}

export default function StudentTasksPage(props: PageProps<"/student/tasks">) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <StudentTasksContent searchParamsPromise={props.searchParams} />
    </Suspense>
  );
}
