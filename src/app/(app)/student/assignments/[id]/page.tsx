import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RouteLoading } from "@/components/foundations";
import { StudentAssignment } from "@/components/student/assignment/StudentAssignment";
import { getCommentsForTarget } from "@/features/comments/queries";
import { getStudentAssignmentDetail } from "@/features/student/queries";
import { requireRole } from "@/lib/auth";

async function StudentAssignmentContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const [{ id }, studentUser] = await Promise.all([
    paramsPromise,
    requireRole("student"),
  ]);
  const [detail, initialComments] = await Promise.all([
    getStudentAssignmentDetail(studentUser.id, id),
    getCommentsForTarget(studentUser, { assignmentId: id }),
  ]);

  if (!detail) {
    notFound();
  }

  return (
    <StudentAssignment
      detail={detail}
      initialComments={initialComments ?? []}
    />
  );
}

export default function StudentAssignmentPage(
  props: PageProps<"/student/assignments/[id]">,
) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <StudentAssignmentContent paramsPromise={props.params} />
    </Suspense>
  );
}
