import type { ReactNode } from "react";
import type { WorkspaceNavItem } from "@/components/layout/types";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";

const ADMIN_NAV_ITEMS: WorkspaceNavItem[] = [
  { href: "/admin", labelKey: "overviewTitle", iconName: "overview" },
  {
    href: "/admin/announcements",
    labelKey: "announcements",
    iconName: "announcements",
  },
  {
    href: "/admin/schedule",
    labelKey: "schedule",
    iconName: "schedule",
  },
  {
    href: "/admin/attendance",
    labelKey: "attendance",
    iconName: "attendance",
  },
  { href: "/admin/classes", labelKey: "classes", iconName: "classes" },
  { href: "/admin/subjects", labelKey: "subjects", iconName: "subjects" },
  { href: "/admin/users", labelKey: "users", iconName: "users" },
  {
    href: "/admin/academic-years",
    labelKey: "academicYears",
    iconName: "terms",
  },
  {
    href: "/admin/settings",
    labelKey: "schoolSettings",
    iconName: "settings",
  },
];

interface AdminLayoutProps {
  children: ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  return (
    <WorkspaceShell roleArea="admin" navItems={ADMIN_NAV_ITEMS}>
      {children}
    </WorkspaceShell>
  );
}
