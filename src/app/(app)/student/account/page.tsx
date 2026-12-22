import { Suspense } from "react";
import { RouteLoading } from "@/components/foundations";
import { StudentWithoutClass } from "@/components/student/home/StudentWithoutClass";
import { StudentAccount } from "@/components/student/StudentAccount";
import { getStudentClassOverview } from "@/features/student/queries";
import { requireRole } from "@/lib/auth";

async function StudentAccountContent() {
  const studentUser = await requireRole("student");
  const overview = await getStudentClassOverview(studentUser.id);

  if (!overview) {
    return <StudentWithoutClass />;
  }

  return <StudentAccount overview={overview} />;
}

export default function StudentAccountPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <StudentAccountContent />
    </Suspense>
  );
}
