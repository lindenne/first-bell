"use client";

import type { ReactNode } from "react";
import { AdminAccountMenu, AdminMobileNav, AdminNav } from "./AdminNav";
import { AreaShell } from "./AreaShell";

interface AdminShellProps {
  adminNamePromise: Promise<string | null>;
  children: ReactNode;
}

export function AdminShell({ adminNamePromise, children }: AdminShellProps) {
  return (
    <AreaShell
      homeHref="/admin"
      menuFitsFrom="desktop"
      topNav={<AdminNav />}
      accountMenu={<AdminAccountMenu adminNamePromise={adminNamePromise} />}
      mobileNav={(closeMenu) => <AdminMobileNav onNavigate={closeMenu} />}
    >
      {children}
    </AreaShell>
  );
}
