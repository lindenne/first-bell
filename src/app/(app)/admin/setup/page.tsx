import { Suspense } from "react";
import { SetupGuide } from "@/components/admin/home/SetupGuide";
import { RouteLoading } from "@/components/foundations";
import { getSetupSteps } from "@/features/admin/guide-queries";
import { requireRole } from "@/lib/auth";

async function AdminSetupContent() {
  await requireRole("admin");
  const steps = await getSetupSteps();

  return <SetupGuide steps={steps} isPage />;
}

export default function AdminSetupPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminSetupContent />
    </Suspense>
  );
}
