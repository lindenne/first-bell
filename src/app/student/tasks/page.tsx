import { Suspense } from "react";
import { RouteLoading } from "@/components/foundations";
import { StudentTasksView } from "@/components/student/StudentTasksView";
import { getStudentAllTasks } from "@/features/student/queries";
import { requireRole } from "@/lib/auth";

async function StudentTasksContent() {
  const studentUser = await requireRole("student");
  const tasks = await getStudentAllTasks(studentUser.id);

  return <StudentTasksView tasks={tasks} />;
}

export default function StudentTasksPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <StudentTasksContent />
    </Suspense>
  );
}
