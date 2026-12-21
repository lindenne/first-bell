import { Suspense, type ReactNode } from "react";
import { TeacherShell } from "@/components/layout/TeacherShell";
import { TeacherSubNav } from "@/components/layout/TeacherSubNav";
import { getStaffReportNavSummary } from "@/features/reports/queries";
import { getCurrentUser } from "@/lib/auth";

interface TeacherLayoutProps {
  children: ReactNode;
}

async function TeacherSubNavLoader() {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== "teacher") {
    return null;
  }

  const summary = await getStaffReportNavSummary(currentUser);
  if (!currentUser.isCounselor && summary.totalCount === 0) {
    return null;
  }

  return <TeacherSubNav newReportCount={summary.newCount} />;
}

export default function TeacherLayout({ children }: TeacherLayoutProps) {
  return (
    <TeacherShell
      navSlot={
        <Suspense fallback={null}>
          <TeacherSubNavLoader />
        </Suspense>
      }
    >
      {children}
    </TeacherShell>
  );
}
