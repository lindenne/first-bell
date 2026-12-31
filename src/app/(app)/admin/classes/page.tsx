import { Suspense } from "react";
import { AdminClasses } from "@/components/admin/classes/AdminClasses";
import { SetupStep } from "@/components/admin/guide/SetupStep";
import { RouteLoading } from "@/components/foundations";
import { getAdminClassesPage } from "@/features/admin/class-queries";
import { requireRole } from "@/lib/auth";

async function AdminClassesContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{
    year?: string | string[];
    step?: string | string[];
  }>;
}) {
  const [{ year, step }] = await Promise.all([
    searchParamsPromise,
    requireRole("admin"),
  ]);
  const page = await getAdminClassesPage(
    typeof year === "string" ? year : undefined,
  );

  return (
    <>
      <SetupStep kind={step === "lessons" ? "lessons" : "classes"} />

      <AdminClasses page={page} />
    </>
  );
}

export default function AdminClassesPage(props: PageProps<"/admin/classes">) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminClassesContent searchParamsPromise={props.searchParams} />
    </Suspense>
  );
}
