"use client";

import { useEffect, useState } from "react";
import {
  BrandLink,
  ButtonLink,
  Caption,
  LocaleLink,
  NavMenu,
  RosterMark,
  TextLink,
} from "@/components/foundations";
import { getLandingPath } from "@/lib/i18n/types";
import type { LandingBrandedProps } from "./types";

const COMPACT_AFTER_PX = 12;

export function LandingTopBar({
  copy,
  appName,
  locale,
}: LandingBrandedProps) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    function handleScroll() {
      setIsScrolled(window.scrollY > COMPACT_AFTER_PX);
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 text-brand-on-navy">
      <div
        data-scrolled={isScrolled}
        className="top-bar mx-auto flex items-center justify-between gap-6 [--top-bar-width:22rem] md:[--top-bar-width:54rem]"
      >
        <div className="flex flex-1">
          <BrandLink href={getLandingPath(locale)}>
            <RosterMark />

            <Caption tone="inherit" emphasis>
              {appName}
            </Caption>
          </BrandLink>
        </div>

        <nav className="hidden items-center gap-7 md:flex">
          <NavMenu
            label={copy.navStudents}
            items={[
              { href: "#students", ...copy.menu.timetable },
              { href: "#classwork", ...copy.menu.assignments },
              { href: "#reports", ...copy.menu.reports },
            ]}
          />

          <NavMenu
            label={copy.navTeachers}
            items={[
              { href: "#teachers", ...copy.menu.attendance },
              { href: "#classwork", ...copy.menu.grades },
              { href: "#exams", ...copy.menu.monitor },
            ]}
          />

          <TextLink href="#exams">{copy.navExams}</TextLink>
        </nav>

        <div className="flex flex-1 items-center justify-end gap-5 whitespace-nowrap">
          <div className="hidden md:block">
            <LocaleLink locale={locale} />
          </div>

          <ButtonLink href="/login" variant={isScrolled ? "primary" : "light"}>
            {copy.logIn}
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}
