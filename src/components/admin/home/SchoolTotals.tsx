"use client";

import {
  Caption,
  Headline,
  SectionTitle,
  TextLink,
} from "@/components/foundations";
import type { AdminHomeData } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";

interface SchoolTotalsProps {
  totals: AdminHomeData["totals"];
}

export function SchoolTotals({ totals }: SchoolTotalsProps) {
  const copy = useLocale().dictionary.admin;

  const items = [
    { label: copy.home.students, value: totals.students, href: "/admin/users" },
    { label: copy.home.teachers, value: totals.teachers, href: "/admin/users" },
    { label: copy.classes, value: totals.classes, href: "/admin/classes" },
    { label: copy.subjects, value: totals.subjects, href: "/admin/subjects" },
  ];

  return (
    <section className="space-y-5">
      <SectionTitle>{copy.home.totalsTitle}</SectionTitle>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-8 border-t border-border-default pt-6 lg:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="flex flex-col-reverse gap-1">
            <dt>
              <Caption>
                <TextLink href={item.href}>{item.label}</TextLink>
              </Caption>
            </dt>

            <dd>
              <Headline as="p">{item.value}</Headline>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
