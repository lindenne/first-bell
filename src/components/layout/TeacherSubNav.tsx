"use client";

import { BookOpen, ShieldAlert } from "lucide-react";
import { usePathname } from "next/navigation";
import { Badge, NavLink } from "@/components/foundations";
import { useLocale } from "@/lib/i18n/context";

interface TeacherSubNavProps {
  newReportCount: number;
}

export function TeacherSubNav({ newReportCount }: TeacherSubNavProps) {
  const pathname = usePathname();
  const { dictionary } = useLocale();

  const isClassesActive =
    pathname === "/teacher" ||
    pathname.startsWith("/teacher/classes") ||
    pathname.startsWith("/teacher/assignments");
  const isReportsActive = pathname.startsWith("/teacher/reports");

  return (
    <nav className="border-t border-border-default bg-canvas/90">
      <div className="mx-auto flex max-w-5xl items-center gap-1.5 overflow-x-auto px-4 py-2 sm:px-6">
        <NavLink href="/teacher" isActive={isClassesActive}>
          <BookOpen className="h-3.5 w-3.5" />
          <span>{dictionary.admin.classes}</span>
        </NavLink>

        <NavLink href="/teacher/reports" isActive={isReportsActive}>
          <ShieldAlert className="h-3.5 w-3.5" />
          <span>{dictionary.reports.staffNavLabel}</span>

          {newReportCount > 0 ? (
            <Badge tone="orange" mono>
              {newReportCount}
            </Badge>
          ) : null}
        </NavLink>
      </div>
    </nav>
  );
}
