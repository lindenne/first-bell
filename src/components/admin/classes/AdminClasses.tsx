"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ButtonLink,
  Copy,
  Input,
  Notice,
  PageHeader,
  Select,
} from "@/components/foundations";
import type { AdminClassesPage } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { ClassGroup } from "./ClassGroup";
import { CreateClassesDialog } from "./CreateClassesDialog";

const SEARCH_FROM = 10;

interface AdminClassesProps {
  page: AdminClassesPage;
}

export function AdminClasses({ page }: AdminClassesProps) {
  const router = useRouter();
  const { dictionary } = useLocale();
  const copy = dictionary.admin.classList;
  const [searchQuery, setSearchQuery] = useState("");
  const { years, selectedYear, classes } = page;

  const searchText = searchQuery.trim().toLowerCase();
  const visibleClasses = classes.filter((schoolClass) =>
    `${schoolClass.name} ${schoolClass.homeroomTeacherName ?? ""}`
      .toLowerCase()
      .includes(searchText),
  );
  const gradeLevels = Array.from(
    new Set(visibleClasses.map((schoolClass) => schoolClass.gradeLevel)),
  );
  const studentCount = classes.reduce(
    (total, schoolClass) => total + schoolClass.studentCount,
    0,
  );

  if (!selectedYear) {
    return (
      <div className="space-y-10">
        <PageHeader title={dictionary.admin.classes} />

        <div className="space-y-6 border-t border-border-default pt-8">
          <Copy>{copy.needsYear}</Copy>

          <ButtonLink href="/admin/academic-years">{copy.openYears}</ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <PageHeader
        title={dictionary.admin.classes}
        meta={fillCopy(copy.summary, {
          year: selectedYear.name,
          classes: classes.length,
          students: studentCount,
        })}
      >
        {years.length > 1 ? (
          <Select
            aria-label={dictionary.admin.academicYears}
            fullWidth={false}
            value={selectedYear.id}
            onChange={(event) =>
              router.push(`/admin/classes?year=${event.target.value}`)
            }
          >
            {years.map((year) => (
              <option key={year.id} value={year.id}>
                {year.isActive
                  ? fillCopy(copy.currentYear, { year: year.name })
                  : year.name}
              </option>
            ))}
          </Select>
        ) : null}

        {selectedYear.isActive ? <CreateClassesDialog /> : null}
      </PageHeader>

      {classes.length >= SEARCH_FROM ? (
        <Input
          type="search"
          aria-label={copy.searchLabel}
          placeholder={copy.searchLabel}
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          className="sm:max-w-sm"
        />
      ) : null}

      {classes.length === 0 ? <Notice>{copy.empty}</Notice> : null}

      {classes.length > 0 && visibleClasses.length === 0 ? (
        <Notice>{dictionary.admin.noMatch}</Notice>
      ) : null}

      {gradeLevels.map((gradeLevel) => (
        <ClassGroup
          key={gradeLevel}
          title={fillCopy(copy.gradeTitle, { grade: gradeLevel })}
          classes={visibleClasses.filter(
            (schoolClass) => schoolClass.gradeLevel === gradeLevel,
          )}
        />
      ))}
    </div>
  );
}
