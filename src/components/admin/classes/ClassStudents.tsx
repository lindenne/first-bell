"use client";

import {
  Caption,
  ConfirmButton,
  FormMessage,
  Notice,
  RowList,
  TextLink,
} from "@/components/foundations";
import { removeStudentFromClassAction } from "@/features/admin/class-actions";
import type { AdminClassDetail } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { useAdminAction } from "../use-admin-action";
import { AddStudentsDialog } from "./AddStudentsDialog";

interface ClassStudentsProps {
  detail: AdminClassDetail;
}

export function ClassStudents({ detail }: ClassStudentsProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.classPage;
  const { errorMessage, isPending, runAction } = useAdminAction();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <AddStudentsDialog detail={detail} />

        <TextLink href="/admin/users/import?kind=student">
          {copy.importInstead}
        </TextLink>
      </div>

      {errorMessage ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}

      {detail.students.length === 0 ? (
        <Notice>{copy.noStudents}</Notice>
      ) : (
        <RowList>
          {detail.students.map((student) => (
            <li
              key={student.id}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3.5"
            >
              <span className="min-w-0 max-w-full">
                <span className="block truncate">
                  <TextLink href={`/admin/users/${student.id}`}>
                    {student.fullName}
                  </TextLink>
                </span>

                <Caption className="block">{student.username}</Caption>
              </span>

              <ConfirmButton
                tone="inherit"
                label={copy.takeOut}
                question={fillCopy(copy.takeOutQuestion, {
                  name: student.fullName,
                  class: detail.name,
                })}
                confirmLabel={copy.takeOut}
                cancelLabel={dictionary.common.cancel}
                disabled={isPending}
                onConfirm={() =>
                  runAction(() =>
                    removeStudentFromClassAction({
                      classId: detail.id,
                      studentId: student.id,
                    }),
                  )
                }
              />
            </li>
          ))}
        </RowList>
      )}
    </div>
  );
}
