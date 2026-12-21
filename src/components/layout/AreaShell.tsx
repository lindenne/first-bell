"use client";

import { Menu } from "lucide-react";
import { Suspense, useState, type ReactNode } from "react";
import {
  BrandScope,
  Button,
  Dialog,
  DialogContent,
  DialogTrigger,
  Divider,
} from "@/components/foundations";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { useLocale } from "@/lib/i18n/context";
import { AccountMenuItems } from "./AccountMenuItems";
import { SchoolBrandLink } from "./SchoolBrandLink";

interface AreaShellProps {
  homeHref: string;
  /** A longer menu needs a wider screen before it fits in the top bar. */
  menuFitsFrom: "tablet" | "desktop";
  topNav: ReactNode;
  accountMenu: ReactNode;
  mobileNav: (closeMenu: () => void) => ReactNode;
  children: ReactNode;
}

const MENU_CLASSES = {
  tablet: {
    side: "md:flex-1",
    actions: "md:flex-1 md:gap-4",
    bar: "hidden md:block",
    trigger: "md:hidden",
  },
  desktop: {
    side: "xl:flex-1",
    // The long menu needs the room, so only the school name side stretches.
    actions: "shrink-0 xl:gap-4",
    bar: "hidden xl:block",
    trigger: "xl:hidden",
  },
};

/** Top bar and page frame shared by the staff areas. */
export function AreaShell({
  homeHref,
  menuFitsFrom,
  topNav,
  accountMenu,
  mobileNav,
  children,
}: AreaShellProps) {
  const { dictionary } = useLocale();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuClasses = MENU_CLASSES[menuFitsFrom];

  return (
    <BrandScope className="flex min-h-screen flex-col bg-canvas text-ink-primary">
      <header className="sticky top-0 z-20 border-b border-border-default bg-canvas/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8 xl:gap-8">
          <div className={`flex min-w-0 ${menuClasses.side}`}>
            <SchoolBrandLink href={homeHref} />
          </div>

          <div className={menuClasses.bar}>
            <Suspense fallback={null}>{topNav}</Suspense>
          </div>

          <div
            className={`flex items-center justify-end gap-1 ${menuClasses.actions}`}
          >
            <NotificationBell />

            <div className={menuClasses.bar}>
              <Suspense fallback={null}>{accountMenu}</Suspense>
            </div>

            <Dialog open={isMenuOpen} onOpenChange={setIsMenuOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="ghost"
                  aria-label={dictionary.teacher.menuLabel}
                  className={`-mr-3 px-3 ${menuClasses.trigger}`}
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </DialogTrigger>

              <DialogContent
                title={dictionary.teacher.menuLabel}
                closeLabel={dictionary.common.close}
              >
                <div className="-mx-3 space-y-3">
                  <Suspense fallback={null}>
                    {mobileNav(() => setIsMenuOpen(false))}
                  </Suspense>

                  <Divider className="mx-3" />

                  <AccountMenuItems />
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8 sm:py-12">
        {children}
      </main>
    </BrandScope>
  );
}
