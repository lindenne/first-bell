"use client";

import { useState } from "react";
import {
  Button,
  Caption,
  Dialog,
  DialogContent,
  Notice,
  PageHeader,
  RowButton,
  RowList,
} from "@/components/foundations";
import type { AdminAcademicYearRow } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { CreateYearForm } from "./CreateYearForm";
import { YearSettings } from "./YearSettings";

interface AdminYearsProps {
  years: AdminAcademicYearRow[];
}

export function AdminYears({ years }: AdminYearsProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.yearList;
  const [openYear, setOpenYear] = useState<AdminAcademicYearRow | "new" | null>(
    null,
  );
  const activeYear = years.find((year) => year.isActive);

  return (
    <div className="space-y-10">
      <PageHeader title={dictionary.admin.academicYears} meta={copy.lead}>
        <Button onClick={() => setOpenYear("new")}>{copy.add}</Button>
      </PageHeader>

      {years.length === 0 ? (
        <Notice>{copy.empty}</Notice>
      ) : (
        <RowList>
          {years.map((year) => (
            <li key={year.id}>
              <RowButton onClick={() => setOpenYear(year)}>
                <span className="min-w-0 flex-1">
                  <Caption tone="primary" emphasis className="block">
                    {year.name}
                  </Caption>

                  <Caption className="block">
                    {fillCopy(copy.summary, {
                      classes: year.classCount,
                      students: year.studentCount,
                    })}
                  </Caption>
                </span>

                <Caption
                  tone={year.isActive ? "primary" : "secondary"}
                  emphasis={year.isActive}
                  className="shrink-0"
                >
                  {year.isActive ? copy.active : copy.inactive}
                </Caption>
              </RowButton>
            </li>
          ))}
        </RowList>
      )}

      <Dialog
        open={openYear !== null}
        onOpenChange={(shouldOpen) => {
          if (!shouldOpen) {
            setOpenYear(null);
          }
        }}
      >
        <DialogContent
          title={openYear === "new" ? copy.add : (openYear?.name ?? "")}
          closeLabel={dictionary.common.close}
        >
          {openYear === "new" ? (
            <CreateYearForm
              activeYearName={activeYear?.name ?? null}
              onDone={() => setOpenYear(null)}
            />
          ) : null}

          {openYear && openYear !== "new" ? (
            <YearSettings
              year={openYear}
              activeYearName={activeYear?.name ?? ""}
              onDone={() => setOpenYear(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
