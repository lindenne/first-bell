"use client";

import {
  ActionCue,
  Badge,
  CardLink,
  getRotatedAccent,
  Kicker,
  Label,
  Muted,
  PageTitle,
} from "@/components/foundations";
import type { AdminOverviewStats } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";

interface AdminOverviewViewProps {
  stats: AdminOverviewStats;
}

export function AdminOverviewView({ stats }: AdminOverviewViewProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin;

  const statCards = [
    {
      href: "/admin/classes",
      label: copy.totalClasses,
      value: stats.totalClasses,
    },
    {
      href: "/admin/subjects",
      label: copy.totalSubjects,
      value: stats.totalSubjects,
    },
    {
      href: "/admin/users",
      label: copy.totalTeachers,
      value: stats.totalTeachers,
    },
    {
      href: "/admin/users",
      label: copy.totalStudents,
      value: stats.totalStudents,
    },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-default pb-5">
        <div className="space-y-1">
          <Kicker>{copy.kicker}</Kicker>
          <PageTitle>{copy.overviewTitle}</PageTitle>
          <Muted>{copy.overviewSubtitle}</Muted>
        </div>

        <Badge tone="green">
          {copy.activeTermLabel}: {stats.activeTermName}
        </Badge>
      </header>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map((statCard, index) => (
          <CardLink
            key={statCard.label}
            href={statCard.href}
            accentTone={getRotatedAccent(index)}
            accentEdge="top"
            className="space-y-2"
          >
            <Label className="block">{statCard.label}</Label>
            <PageTitle>{statCard.value}</PageTitle>
            <ActionCue>{copy.manage}</ActionCue>
          </CardLink>
        ))}
      </section>
    </div>
  );
}
