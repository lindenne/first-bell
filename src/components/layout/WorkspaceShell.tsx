"use client";

import {
  BookMarked,
  Calendar,
  ClipboardCheck,
  Clock,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  Menu,
  School,
  Settings,
  Users,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ChangePasswordDialog } from "@/components/auth/ChangePasswordDialog";
import { SignOutButton } from "@/components/auth/SignOutButton";
import {
  BrandLink,
  BrandMark,
  Button,
  CardTitle,
  Dialog,
  DialogContent,
  DialogTrigger,
  Divider,
  LocaleToggle,
  Muted,
  NavLink,
  ThemeToggle,
} from "@/components/foundations";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { useLocale } from "@/lib/i18n/context";
import { useSchoolProfile } from "@/lib/school/context";
import type { WorkspaceNavItem } from "./types";

interface WorkspaceShellProps {
  roleArea: "teacher" | "admin";
  navItems: WorkspaceNavItem[];
  children: ReactNode;
}

const NAV_ICONS = {
  desk: GraduationCap,
  overview: LayoutDashboard,
  announcements: Megaphone,
  schedule: Clock,
  attendance: ClipboardCheck,
  classes: School,
  subjects: BookMarked,
  users: Users,
  terms: Calendar,
  settings: Settings,
};

export function WorkspaceShell({
  roleArea,
  navItems,
  children,
}: WorkspaceShellProps) {
  const pathname = usePathname();
  const { dictionary } = useLocale();
  const schoolProfile = useSchoolProfile();
  const [isNavMenuOpen, setIsNavMenuOpen] = useState(false);

  function getNavLabel(labelKey: WorkspaceNavItem["labelKey"]): string {
    if (labelKey === "yourClasses") {
      return dictionary.teacher.yourClasses;
    }

    return dictionary.admin[labelKey];
  }

  function isNavItemActive(navItem: WorkspaceNavItem): boolean {
    const isRoot = navItem.href === "/admin" || navItem.href === "/teacher";

    return isRoot ? pathname === navItem.href : pathname.startsWith(navItem.href);
  }

  const activeNavItem = navItems.find(isNavItemActive) ?? navItems[0];
  const activeNavLabel = activeNavItem ? getNavLabel(activeNavItem.labelKey) : "";

  const areaTitle =
    roleArea === "teacher"
      ? dictionary.teacher.deskKicker
      : dictionary.admin.kicker;

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="sticky top-0 z-20 border-b border-border-default bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-6">
          <div className="flex items-center gap-2">
            <Dialog open={isNavMenuOpen} onOpenChange={setIsNavMenuOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={areaTitle}
                  className="px-2 lg:hidden"
                >
                  <Menu className="h-4 w-4" />
                  <span className="hidden sm:inline">{activeNavLabel}</span>
                </Button>
              </DialogTrigger>

              <DialogContent
                title={areaTitle}
                closeLabel={dictionary.common.close}
              >
                <div className="space-y-4">
                  <nav
                    className="flex flex-col gap-1.5"
                    onClick={() => setIsNavMenuOpen(false)}
                  >
                    {navItems.map((navItem) => {
                      const IconComponent = NAV_ICONS[navItem.iconName];

                      return (
                        <NavLink
                          key={navItem.href}
                          href={navItem.href}
                          isActive={isNavItemActive(navItem)}
                          layout="sidebar"
                        >
                          <IconComponent className="h-4 w-4 shrink-0" />
                          <span>{getNavLabel(navItem.labelKey)}</span>
                        </NavLink>
                      );
                    })}
                  </nav>

                  <div className="space-y-3 sm:hidden">
                    <Divider />

                    <div className="flex items-center justify-between gap-3">
                      <Muted size="sm">
                        {dictionary.common.lightMode} /{" "}
                        {dictionary.common.darkMode}
                      </Muted>
                      <ThemeToggle />
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <Muted size="sm">{dictionary.common.languageLabel}</Muted>
                      <LocaleToggle />
                    </div>

                    <Divider />

                    <div className="flex flex-col gap-2">
                      <ChangePasswordDialog fullWidth />
                      <SignOutButton variant="secondary" className="w-full" />
                    </div>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <BrandLink
              href={roleArea === "teacher" ? "/teacher" : "/admin"}
              className="min-w-0"
            >
              <BrandMark />

              <div className="min-w-0">
                <CardTitle
                  size="sm"
                  className="max-w-44 truncate whitespace-nowrap sm:max-w-64"
                >
                  {schoolProfile.schoolName}
                </CardTitle>
                <Muted size="sm" className="hidden sm:block">
                  {areaTitle}
                </Muted>
              </div>
            </BrandLink>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <NotificationBell />

            <div className="hidden items-center gap-2 sm:flex">
              <ThemeToggle />
              <LocaleToggle />
              <ChangePasswordDialog compact />
              <SignOutButton compact />
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row">
        <aside className="hidden lg:block lg:w-56 lg:shrink-0">
          <nav className="flex flex-col gap-1.5">
            {navItems.map((navItem) => {
              const IconComponent = NAV_ICONS[navItem.iconName];

              return (
                <NavLink
                  key={navItem.href}
                  href={navItem.href}
                  isActive={isNavItemActive(navItem)}
                  layout="sidebar"
                >
                  <IconComponent className="h-4 w-4 shrink-0" />
                  <span>{getNavLabel(navItem.labelKey)}</span>
                </NavLink>
              );
            })}
          </nav>
        </aside>

        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
