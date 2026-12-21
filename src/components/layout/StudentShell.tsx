"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BrandScope, NavLink } from "@/components/foundations";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { useLocale } from "@/lib/i18n/context";
import { SchoolBrandLink } from "./SchoolBrandLink";

interface StudentShellProps {
  children: ReactNode;
}

export function StudentShell({ children }: StudentShellProps) {
  const pathname = usePathname();
  const { dictionary } = useLocale();
  const copy = dictionary.student;

  const navItems = [
    {
      href: "/student",
      label: copy.home.today,
      isActive:
        pathname === "/student" || pathname.startsWith("/student/subjects"),
    },
    {
      href: "/student/tasks",
      label: copy.navTasks,
      isActive:
        pathname.startsWith("/student/tasks") ||
        pathname.startsWith("/student/assignments") ||
        pathname.startsWith("/student/exams"),
    },
    {
      href: "/student/report",
      label: copy.navReport,
      isActive: pathname.startsWith("/student/report"),
    },
    {
      href: "/student/account",
      label: copy.navAccount,
      isActive: pathname.startsWith("/student/account"),
    },
  ];

  // A running exam marks itself with data-focus-mode, which takes the menu away.
  return (
    <BrandScope className="group/shell flex min-h-screen flex-col bg-canvas text-ink-primary">
      <header className="group-has-data-focus-mode/shell:hidden sticky top-0 z-20 border-b border-border-default bg-canvas/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex min-w-0 md:flex-1">
            <SchoolBrandLink href="/student" />
          </div>

          <nav
            aria-label={dictionary.teacher.menuLabel}
            className="hidden items-center gap-7 md:flex"
          >
            {navItems.map((navItem) => (
              <NavLink
                key={navItem.href}
                href={navItem.href}
                isActive={navItem.isActive}
                layout="plain"
              >
                {navItem.label}
              </NavLink>
            ))}
          </nav>

          <div className="-mr-2 flex justify-end md:flex-1">
            <NotificationBell />
          </div>
        </div>
      </header>

      <main className="flex-1 pb-16 group-has-data-focus-mode/shell:pb-0 md:pb-0">{children}</main>

      {/* Students mostly use phones, so the menu sits where a thumb reaches. */}
      <nav
        aria-label={dictionary.teacher.menuLabel}
        className="group-has-data-focus-mode/shell:hidden fixed inset-x-0 bottom-0 z-20 border-t border-border-default bg-canvas md:hidden"
      >
        <div className="grid grid-cols-4 px-2">
          {navItems.map((navItem) => (
            <NavLink
              key={navItem.href}
              href={navItem.href}
              isActive={navItem.isActive}
              layout="bottom"
            >
              {navItem.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </BrandScope>
  );
}
