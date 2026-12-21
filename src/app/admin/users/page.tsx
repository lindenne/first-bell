import { Suspense } from "react";
import { AdminUsersView } from "@/components/admin/AdminUsersView";
import { RouteLoading } from "@/components/foundations";
import { getAdminUsers } from "@/features/admin/queries";
import { requireRole } from "@/lib/auth";

async function AdminUsersContent() {
  await requireRole("admin");
  const users = await getAdminUsers();

  return <AdminUsersView users={users} />;
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminUsersContent />
    </Suspense>
  );
}
