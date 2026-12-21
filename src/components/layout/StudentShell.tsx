"use client";

import { BookOpen, CheckSquare, ShieldAlert, User } from "lucide-react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  BrandLink,
  BrandMark,
  CardTitle,
  LocaleToggle,
  NavLink,
  ThemeToggle,
} from "@/components/foundations";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { useLocale } from "@/lib/i18n/context";
import { useSchoolProfile } from "@/lib/school/context";

interface StudentShellProps {
  children: ReactNode;
}

export function StudentShell({ children }: StudentShellProps) {
  const pathname = usePathname();
  const { dictionary } = useLocale();
  const schoolProfile = useSchoolProfile();

  const navItems = [
    {
      href: "/student",
      label: dictionary.student.navClass,
      icon: BookOpen,
      isActive:
        pathname === "/student" || pathname.startsWith("/student/subjects"),
    },
    {
      href: "/student/tasks",
      label: dictionary.student.navTasks,
      icon: CheckSquare,
      isActive:
        pathname.startsWith("/student/tasks") ||
        pathname.startsWith("/student/assignments"),
    },
    {
      href: "/student/report",
      label: dictionary.student.navReport,
      icon: ShieldAlert,
      isActive: pathname.startsWith("/student/report"),
    },
    {
      href: "/student/account",
      label: dictionary.student.navAccount,
      icon: User,
      isActive: pathname.startsWith("/student/account"),
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="sticky top-0 z-20 border-b border-border-default bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-6">
          <BrandLink href="/student" className="min-w-0 gap-2 sm:gap-2.5">
            <BrandMark />

            <CardTitle
              size="sm"
              className="max-w-40 truncate whitespace-nowrap sm:max-w-56"
            >
              {schoolProfile.schoolName}
            </CardTitle>
          </BrandLink>

          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((navItem) => (
              <NavLink
                key={navItem.href}
                href={navItem.href}
                isActive={navItem.isActive}
                layout="inline"
              >
                {navItem.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <NotificationBell />
            <ThemeToggle />
            <LocaleToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 pb-24 md:pb-10">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-border-default bg-surface md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-4">
          {navItems.map((navItem) => {
            const IconComponent = navItem.icon;

            return (
              <NavLink
                key={navItem.href}
                href={navItem.href}
                isActive={navItem.isActive}
                layout="bottom"
              >
                <IconComponent className="h-4 w-4" />
                <span>{navItem.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
