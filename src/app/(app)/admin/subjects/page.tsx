import { Suspense } from "react";
import { AdminSubjects } from "@/components/admin/subjects/AdminSubjects";
import { SetupStep } from "@/components/admin/guide/SetupStep";
import { RouteLoading } from "@/components/foundations";
import { getAdminSubjects } from "@/features/admin/queries";
import { requireRole } from "@/lib/auth";

async function AdminSubjectsContent() {
  await requireRole("admin");
  const subjects = await getAdminSubjects();

  return (
    <>
      <SetupStep kind="subjects" />

      <AdminSubjects subjects={subjects} />
    </>
  );
}

export default function AdminSubjectsPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminSubjectsContent />
    </Suspense>
  );
}
