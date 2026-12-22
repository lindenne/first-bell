import type { ReactNode } from "react";
import { TeacherShell } from "@/components/layout/TeacherShell";
import { getTeacherNavigation } from "@/features/teacher/queries";

interface TeacherLayoutProps {
  children: ReactNode;
}

export default function TeacherLayout({ children }: TeacherLayoutProps) {
  // The menu streams in on its own so pages never wait for it.
  return (
    <TeacherShell navigationPromise={getTeacherNavigation()}>
      {children}
    </TeacherShell>
  );
}
