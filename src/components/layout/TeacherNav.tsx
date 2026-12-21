"use client";

import { usePathname } from "next/navigation";
import { use } from "react";
import {
  Caption,
  NavLink,
  NavMenu,
  PopoverMenu,
} from "@/components/foundations";
import type { TeacherNavigation } from "@/features/teacher/types";
import { useLocale } from "@/lib/i18n/context";
import { AccountMenuItems } from "./AccountMenuItems";

interface TeacherNavProps {
  navigationPromise: Promise<TeacherNavigation | null>;
}

export function TeacherNav({ navigationPromise }: TeacherNavProps) {
  const navigation = use(navigationPromise);
  const pathname = usePathname();
  const { dictionary } = useLocale();
  const copy = dictionary.teacher;

  if (!navigation) {
    return null;
  }

  const isInClass =
    pathname.startsWith("/teacher/classes") ||
    pathname.startsWith("/teacher/assignments") ||
    pathname.startsWith("/teacher/exams");

  return (
    <nav aria-label={copy.menuLabel} className="flex items-center gap-7">
      <NavLink href="/teacher" isActive={pathname === "/teacher"} layout="plain">
        {copy.navToday}
      </NavLink>

      {navigation.classes.length > 0 ? (
        <div className={isInClass ? "text-ink-primary" : "text-ink-secondary"}>
          <NavMenu
            label={copy.navClasses}
            items={navigation.classes.map((taughtClass) => ({
              href: `/teacher/classes/${taughtClass.classSubjectId}`,
              title: taughtClass.className,
              description: taughtClass.subjectName,
            }))}
          />
        </div>
      ) : null}

      {navigation.hasReports ? (
        <NavLink
          href="/teacher/reports"
          isActive={pathname.startsWith("/teacher/reports")}
          layout="plain"
        >
          {dictionary.reports.staffNavLabel}

          {navigation.newReportCount > 0
            ? ` (${navigation.newReportCount})`
            : null}
        </NavLink>
      ) : null}
    </nav>
  );
}

export function TeacherAccountMenu({ navigationPromise }: TeacherNavProps) {
  const navigation = use(navigationPromise);
  const { dictionary } = useLocale();

  return (
    <PopoverMenu
      align="end"
      label={navigation?.teacherName ?? dictionary.teacher.accountMenu}
    >
      {() => <AccountMenuItems />}
    </PopoverMenu>
  );
}

interface TeacherMobileNavProps extends TeacherNavProps {
  onNavigate: () => void;
}

export function TeacherMobileNav({
  navigationPromise,
  onNavigate,
}: TeacherMobileNavProps) {
  const navigation = use(navigationPromise);
  const pathname = usePathname();
  const { dictionary } = useLocale();
  const copy = dictionary.teacher;

  if (!navigation) {
    return null;
  }

  return (
    <nav
      aria-label={copy.menuLabel}
      onClick={onNavigate}
      className="flex flex-col"
    >
      <NavLink href="/teacher" isActive={pathname === "/teacher"} layout="menu">
        {copy.navToday}
      </NavLink>

      {navigation.classes.map((taughtClass) => {
        const classHref = `/teacher/classes/${taughtClass.classSubjectId}`;

        return (
          <NavLink
            key={taughtClass.classSubjectId}
            href={classHref}
            isActive={pathname === classHref}
            layout="menu"
          >
            {taughtClass.className}{" "}
            <Caption>{taughtClass.subjectName}</Caption>
          </NavLink>
        );
      })}

      {navigation.hasReports ? (
        <NavLink
          href="/teacher/reports"
          isActive={pathname.startsWith("/teacher/reports")}
          layout="menu"
        >
          {dictionary.reports.staffNavLabel}

          {navigation.newReportCount > 0
            ? ` (${navigation.newReportCount})`
            : null}
        </NavLink>
      ) : null}
    </nav>
  );
}
