import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RouteLoading } from "@/components/foundations";
import { TeacherAssignment } from "@/components/teacher/assignment/TeacherAssignment";
import { getCommentsForTarget } from "@/features/comments/queries";
import { getTeacherAssignmentDetail } from "@/features/teacher/queries";
import { requireRole } from "@/lib/auth";

async function TeacherAssignmentContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const [{ id }, teacherUser] = await Promise.all([
    paramsPromise,
    requireRole("teacher"),
  ]);
  const [detail, initialComments] = await Promise.all([
    getTeacherAssignmentDetail(teacherUser.id, id),
    getCommentsForTarget(teacherUser, { assignmentId: id }),
  ]);

  if (!detail) {
    notFound();
  }

  return (
    <TeacherAssignment
      detail={detail}
      initialComments={initialComments ?? []}
    />
  );
}

export default function TeacherAssignmentPage(
  props: PageProps<"/teacher/assignments/[id]">,
) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <TeacherAssignmentContent paramsPromise={props.params} />
    </Suspense>
  );
}
