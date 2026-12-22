import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RouteLoading } from "@/components/foundations";
import { TeacherExam } from "@/components/teacher/exams/TeacherExam";
import { getTeacherExamDetail } from "@/features/exams/queries";
import { requireRole } from "@/lib/auth";

async function TeacherExamContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const [{ id }, teacherUser] = await Promise.all([
    paramsPromise,
    requireRole("teacher"),
  ]);

  const detail = await getTeacherExamDetail(teacherUser.id, id);
  if (!detail) {
    notFound();
  }

  return <TeacherExam initialDetail={detail} />;
}

export default function TeacherExamPage(props: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <TeacherExamContent paramsPromise={props.params} />
    </Suspense>
  );
}
