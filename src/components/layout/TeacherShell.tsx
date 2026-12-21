"use client";

import type { ReactNode } from "react";
import type { TeacherNavigation } from "@/features/teacher/types";
import { AreaShell } from "./AreaShell";
import { TeacherAccountMenu, TeacherMobileNav, TeacherNav } from "./TeacherNav";

interface TeacherShellProps {
  navigationPromise: Promise<TeacherNavigation | null>;
  children: ReactNode;
}

export function TeacherShell({
  navigationPromise,
  children,
}: TeacherShellProps) {
  return (
    <AreaShell
      homeHref="/teacher"
      menuFitsFrom="tablet"
      topNav={<TeacherNav navigationPromise={navigationPromise} />}
      accountMenu={<TeacherAccountMenu navigationPromise={navigationPromise} />}
      mobileNav={(closeMenu) => (
        <TeacherMobileNav
          navigationPromise={navigationPromise}
          onNavigate={closeMenu}
        />
      )}
    >
      {children}
    </AreaShell>
  );
}
