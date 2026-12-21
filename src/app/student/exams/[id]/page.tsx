import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RouteLoading } from "@/components/foundations";
import { StudentExamRunner } from "@/components/student/StudentExamRunner";
import { getStudentExamRunnerData } from "@/features/exams/queries";
import { requireRole } from "@/lib/auth";

async function StudentExamContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const [{ id }, studentUser] = await Promise.all([
    paramsPromise,
    requireRole("student"),
  ]);

  const data = await getStudentExamRunnerData(studentUser.id, id);
  if (!data) {
    notFound();
  }

  return <StudentExamRunner data={data} />;
}

export default function StudentExamPage(props: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <StudentExamContent paramsPromise={props.params} />
    </Suspense>
  );
}
