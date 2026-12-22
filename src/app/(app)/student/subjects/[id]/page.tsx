import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RouteLoading } from "@/components/foundations";
import { StudentSubject } from "@/components/student/StudentSubject";
import { getStudentExamsForSubject } from "@/features/exams/queries";
import { getStudentSubjectDetail } from "@/features/student/queries";
import { requireRole } from "@/lib/auth";

async function StudentSubjectContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const [{ id }, studentUser] = await Promise.all([
    paramsPromise,
    requireRole("student"),
  ]);
  const [detail, subjectExams] = await Promise.all([
    getStudentSubjectDetail(studentUser.id, id),
    getStudentExamsForSubject(studentUser.id, id),
  ]);

  if (!detail) {
    notFound();
  }

  return <StudentSubject detail={detail} exams={subjectExams} />;
}

export default function StudentSubjectPage(
  props: PageProps<"/student/subjects/[id]">,
) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <StudentSubjectContent paramsPromise={props.params} />
    </Suspense>
  );
}
