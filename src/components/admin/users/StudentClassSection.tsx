"use client";

import { useState, type SubmitEvent } from "react";
import {
  Button,
  Caption,
  FormMessage,
  SectionTitle,
  Select,
} from "@/components/foundations";
import type { AdminUserDetail } from "@/features/admin/types";
import { setStudentClassAction } from "@/features/admin/user-actions";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { useAdminAction } from "../use-admin-action";

interface StudentClassSectionProps {
  user: AdminUserDetail;
}

export function StudentClassSection({ user }: StudentClassSectionProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.people;
  const { errorMessage, isPending, runAction } = useAdminAction();
  const [draftClassId, setDraftClassId] = useState<string | null>(null);

  const currentClassId = user.classId ?? "";
  const classId = draftClassId ?? currentClassId;
  const newClass = user.classes.find(
    (schoolClass) => schoolClass.id === classId,
  );
  const isChanged = classId !== currentClassId;

  function describeChange(): string {
    if (!newClass) {
      return fillCopy(copy.willLeave, { class: user.className ?? "" });
    }

    return user.className
      ? fillCopy(copy.willMove, { from: user.className, to: newClass.name })
      : fillCopy(copy.willJoin, { class: newClass.name });
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    runAction(
      () =>
        setStudentClassAction({ studentId: user.id, classId: classId || null }),
      () => setDraftClassId(null),
    );
  }

  return (
    <section className="space-y-4">
      <SectionTitle>{copy.classLabel}</SectionTitle>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex max-w-md items-center gap-3">
          <Select
            aria-label={copy.classLabel}
            value={classId}
            onChange={(event) => setDraftClassId(event.target.value)}
          >
            <option value="">{copy.withoutClass}</option>

            {user.classes.map((schoolClass) => (
              <option key={schoolClass.id} value={schoolClass.id}>
                {schoolClass.name}
              </option>
            ))}
          </Select>

          <Button type="submit" disabled={isPending || !isChanged}>
            {dictionary.common.save}
          </Button>
        </div>

        {isChanged ? (
          <Caption tone="primary" role="status" className="block">
            {describeChange()}
          </Caption>
        ) : null}

        {errorMessage ? (
          <FormMessage tone="error">{errorMessage}</FormMessage>
        ) : null}
      </form>
    </section>
  );
}
