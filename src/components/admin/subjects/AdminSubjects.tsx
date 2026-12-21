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
import type { AdminSubjectRow } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { SubjectForm } from "./SubjectForm";

interface AdminSubjectsProps {
  subjects: AdminSubjectRow[];
}

export function AdminSubjects({ subjects }: AdminSubjectsProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.subjectList;
  const [openSubject, setOpenSubject] = useState<AdminSubjectRow | "new" | null>(
    null,
  );

  return (
    <div className="space-y-10">
      <PageHeader title={dictionary.admin.subjects}>
        <Button onClick={() => setOpenSubject("new")}>{copy.add}</Button>
      </PageHeader>

      {subjects.length === 0 ? (
        <Notice>{copy.empty}</Notice>
      ) : (
        <RowList>
          {subjects.map((subject) => (
            <li key={subject.id}>
              <RowButton onClick={() => setOpenSubject(subject)}>
                <span className="min-w-0 flex-1">
                  <Caption tone="primary" emphasis className="block">
                    {subject.name}
                  </Caption>

                  <Caption className="block">{subject.code}</Caption>
                </span>

                <Caption className="shrink-0">
                  {subject.classCount > 0
                    ? fillCopy(copy.classCount, { count: subject.classCount })
                    : copy.notTaught}
                </Caption>
              </RowButton>
            </li>
          ))}
        </RowList>
      )}

      <Dialog
        open={openSubject !== null}
        onOpenChange={(shouldOpen) => {
          if (!shouldOpen) {
            setOpenSubject(null);
          }
        }}
      >
        <DialogContent
          title={openSubject === "new" ? copy.add : copy.edit}
          closeLabel={dictionary.common.close}
        >
          {openSubject ? (
            <SubjectForm
              subject={openSubject === "new" ? undefined : openSubject}
              onDone={() => setOpenSubject(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
