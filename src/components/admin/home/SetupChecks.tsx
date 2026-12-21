"use client";

import {
  Caption,
  Notice,
  RowLink,
  RowList,
  SectionTitle,
} from "@/components/foundations";
import type { SetupCheck, SetupCheckKind } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

const PREVIEW_NAMES = 4;

const CHECK_LINKS: Record<SetupCheckKind, string> = {
  noActiveYear: "/admin/academic-years",
  noCounselor: "/admin/users?role=teacher",
  noHomeroom: "/admin/classes",
  noSubjects: "/admin/classes",
  noStudents: "/admin/classes",
  inactiveTeacher: "/admin/classes",
  doubleBooked: "/admin/schedule",
  noTimetable: "/admin/schedule",
  noClass: "/admin/users?role=student&class=none",
};

interface SetupChecksProps {
  checks: SetupCheck[];
}

export function SetupChecks({ checks }: SetupChecksProps) {
  const copy = useLocale().dictionary.admin.home;

  function describe({ kind, names }: SetupCheck): string {
    if (names.length === 0) {
      return copy.checkHints[kind as keyof typeof copy.checkHints];
    }

    const shownNames = names.slice(0, PREVIEW_NAMES).join(", ");
    const hiddenCount = names.length - PREVIEW_NAMES;

    return hiddenCount > 0
      ? fillCopy(copy.andMore, { names: shownNames, count: hiddenCount })
      : shownNames;
  }

  return (
    <section className="space-y-5">
      <SectionTitle>{copy.checksTitle}</SectionTitle>

      {checks.length === 0 ? (
        <Notice>{copy.checksDone}</Notice>
      ) : (
        <RowList>
          {checks.map((check) => (
            <li key={check.kind}>
              <RowLink href={CHECK_LINKS[check.kind]}>
                <span className="min-w-0 flex-1">
                  <Caption tone="primary" emphasis className="block">
                    {copy.checks[check.kind]}
                  </Caption>

                  <Caption className="block">{describe(check)}</Caption>
                </span>

                {check.names.length > 0 ? (
                  <Caption tone="primary" emphasis className="shrink-0">
                    {check.names.length}
                  </Caption>
                ) : null}
              </RowLink>
            </li>
          ))}
        </RowList>
      )}
    </section>
  );
}
