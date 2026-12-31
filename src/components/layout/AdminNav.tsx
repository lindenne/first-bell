"use client";

import { usePathname } from "next/navigation";
import { use } from "react";
import {
  Caption,
  NavLink,
  NavMenu,
  PopoverMenu,
} from "@/components/foundations";
import { useLocale } from "@/lib/i18n/context";
import { AccountMenuItems } from "./AccountMenuItems";

// Pages used through the week sit in the bar. The ones that are set up once a
// year share a single menu, so the bar stays short.
function useAdminNavigation() {
  const pathname = usePathname();
  const copy = useLocale().dictionary.admin;

  const weeklyItems = [
    { href: "/admin", label: copy.nav.overview },
    { href: "/admin/classes", label: copy.classes },
    { href: "/admin/users", label: copy.users },
    { href: "/admin/schedule", label: copy.schedule },
    { href: "/admin/attendance", label: copy.attendance },
    { href: "/admin/announcements", label: copy.announcements },
  ];

  const setupItems = [
    {
      href: "/admin/setup",
      title: copy.nav.guide,
      description: copy.nav.guideHint,
    },
    {
      href: "/admin/subjects",
      title: copy.subjects,
      description: copy.nav.subjectsHint,
    },
    {
      href: "/admin/academic-years",
      title: copy.academicYears,
      description: copy.nav.academicYearsHint,
    },
    {
      href: "/admin/settings",
      title: copy.schoolSettings,
      description: copy.nav.schoolHint,
    },
  ];

  function isActive(href: string): boolean {
    return href === "/admin" ? pathname === href : pathname.startsWith(href);
  }

  return { weeklyItems, setupItems, isActive };
}

export function AdminNav() {
  const { dictionary } = useLocale();
  const { weeklyItems, setupItems, isActive } = useAdminNavigation();
  const isInSetup = setupItems.some((item) => isActive(item.href));

  return (
    <nav
      aria-label={dictionary.teacher.menuLabel}
      className="flex items-center gap-5"
    >
      {weeklyItems.map((item) => (
        <NavLink
          key={item.href}
          href={item.href}
          isActive={isActive(item.href)}
          layout="plain"
        >
          {item.label}
        </NavLink>
      ))}

      <div className={isInSetup ? "text-ink-primary" : "text-ink-secondary"}>
        <NavMenu label={dictionary.admin.nav.setup} items={setupItems} />
      </div>
    </nav>
  );
}

interface AdminMobileNavProps {
  onNavigate: () => void;
}

export function AdminMobileNav({ onNavigate }: AdminMobileNavProps) {
  const { dictionary } = useLocale();
  const { weeklyItems, setupItems, isActive } = useAdminNavigation();

  return (
    <nav
      aria-label={dictionary.teacher.menuLabel}
      onClick={onNavigate}
      className="flex flex-col"
    >
      {weeklyItems.map((item) => (
        <NavLink
          key={item.href}
          href={item.href}
          isActive={isActive(item.href)}
          layout="menu"
        >
          {item.label}
        </NavLink>
      ))}

      <Caption className="px-3 pb-1 pt-4">{dictionary.admin.nav.setup}</Caption>

      {setupItems.map((item) => (
        <NavLink
          key={item.href}
          href={item.href}
          isActive={isActive(item.href)}
          layout="menu"
        >
          {item.title}
        </NavLink>
      ))}
    </nav>
  );
}

interface AdminAccountMenuProps {
  adminNamePromise: Promise<string | null>;
}

export function AdminAccountMenu({ adminNamePromise }: AdminAccountMenuProps) {
  const adminName = use(adminNamePromise);
  const { dictionary } = useLocale();

  return (
    <PopoverMenu align="end" label={adminName ?? dictionary.teacher.accountMenu}>
      {() => <AccountMenuItems />}
    </PopoverMenu>
  );
}
