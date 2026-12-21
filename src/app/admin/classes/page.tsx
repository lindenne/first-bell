import { Suspense } from "react";
import { AdminClassesView } from "@/components/admin/AdminClassesView";
import { RouteLoading } from "@/components/foundations";
import { getAdminClasses } from "@/features/admin/queries";
import { requireRole } from "@/lib/auth";

async function AdminClassesContent() {
  await requireRole("admin");
  const classes = await getAdminClasses();

  return <AdminClassesView classes={classes} />;
}

export default function AdminClassesPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminClassesContent />
    </Suspense>
  );
}
