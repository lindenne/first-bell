"use client";

import { useEffect, useState } from "react";
import {
  ButtonLink,
  LocaleLink,
  NavMenu,
  TextLink,
} from "@/components/foundations";
import type { LandingFrameProps } from "./types";

const COMPACT_AFTER_PX = 12;

export function LandingTopBar({
  copy,
  brand,
  themeSwitch,
  locale,
}: LandingFrameProps) {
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
        className="top-bar mx-auto flex items-center justify-between gap-6 [--top-bar-width:22rem] md:[--top-bar-width:54rem] lg:[--top-bar-width:62rem]"
      >
        <div className="flex min-w-0 flex-1">
          {brand}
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

        <div className="flex items-center justify-end md:flex-1 gap-5 whitespace-nowrap">
          <div className="hidden items-center gap-5 md:flex">
            {/* A tablet has no room beside the school name, so the footer has it there. */}
            <div className="hidden lg:block">{themeSwitch}</div>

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
