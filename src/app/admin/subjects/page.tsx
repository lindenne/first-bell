import { Suspense } from "react";
import { AdminSubjectsView } from "@/components/admin/AdminSubjectsView";
import { RouteLoading } from "@/components/foundations";
import { getAdminSubjects } from "@/features/admin/queries";
import { requireRole } from "@/lib/auth";

async function AdminSubjectsContent() {
  await requireRole("admin");
  const subjects = await getAdminSubjects();

  return <AdminSubjectsView subjects={subjects} />;
}

export default function AdminSubjectsPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminSubjectsContent />
    </Suspense>
  );
}
