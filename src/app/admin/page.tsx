import { Suspense } from "react";
import { AdminOverviewView } from "@/components/admin/AdminOverviewView";
import { RouteLoading } from "@/components/foundations";
import { getAdminOverviewStats } from "@/features/admin/queries";
import { requireRole } from "@/lib/auth";

async function AdminHomeContent() {
  await requireRole("admin");
  const stats = await getAdminOverviewStats();

  return <AdminOverviewView stats={stats} />;
}

export default function AdminHomePage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminHomeContent />
    </Suspense>
  );
}
