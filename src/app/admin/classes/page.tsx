import { Suspense } from "react";
import { AdminClasses } from "@/components/admin/classes/AdminClasses";
import { RouteLoading } from "@/components/foundations";
import { getAdminClassesPage } from "@/features/admin/class-queries";
import { requireRole } from "@/lib/auth";

async function AdminClassesContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ year?: string | string[] }>;
}) {
  const [{ year }] = await Promise.all([
    searchParamsPromise,
    requireRole("admin"),
  ]);
  const page = await getAdminClassesPage(
    typeof year === "string" ? year : undefined,
  );

  return <AdminClasses page={page} />;
}

export default function AdminClassesPage(props: PageProps<"/admin/classes">) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminClassesContent searchParamsPromise={props.searchParams} />
    </Suspense>
  );
}
