import type { ReactNode } from "react";
import { StudentShell } from "@/components/layout/StudentShell";

interface StudentLayoutProps {
  children: ReactNode;
}

export default function StudentLayout({ children }: StudentLayoutProps) {
  return <StudentShell>{children}</StudentShell>;
}
