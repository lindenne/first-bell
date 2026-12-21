import { Suspense } from "react";
import {
  EmptyState,
  PageContainer,
  RouteLoading,
} from "@/components/foundations";
import { StudentAccountView } from "@/components/student/StudentAccountView";
import { getStudentClassOverview } from "@/features/student/queries";
import { requireRole } from "@/lib/auth";

async function StudentAccountContent() {
  const studentUser = await requireRole("student");
  const overview = await getStudentClassOverview(studentUser.id);

  if (!overview) {
    return (
      <PageContainer>
        <EmptyState
          title="No class enrollment found"
          description="Ask your school administrator to assign you to a class."
        />
      </PageContainer>
    );
  }

  return <StudentAccountView overview={overview} />;
}

export default function StudentAccountPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <StudentAccountContent />
    </Suspense>
  );
}
