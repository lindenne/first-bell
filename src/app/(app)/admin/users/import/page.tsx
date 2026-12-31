import { Suspense } from "react";
import { ImportPeople } from "@/components/admin/users/import/ImportPeople";
import { SetupStep } from "@/components/admin/guide/SetupStep";
import { RouteLoading } from "@/components/foundations";
import { requireRole } from "@/lib/auth";

async function ImportPeopleContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ kind?: string | string[] }>;
}) {
  const [{ kind }] = await Promise.all([
    searchParamsPromise,
    requireRole("admin"),
  ]);
  const initialKind = kind === "teacher" ? "teacher" : "student";

  return (
    <>
      <SetupStep kind={initialKind === "teacher" ? "teachers" : "students"} />

      <ImportPeople key={initialKind} initialKind={initialKind} />
    </>
  );
}

export default function ImportPeoplePage(
  props: PageProps<"/admin/users/import">,
) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <ImportPeopleContent searchParamsPromise={props.searchParams} />
    </Suspense>
  );
}
