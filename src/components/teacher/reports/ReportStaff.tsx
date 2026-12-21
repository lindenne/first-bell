"use client";

import { useState, type SubmitEvent } from "react";
import {
  Button,
  Caption,
  ConfirmButton,
  Notice,
  SectionTitle,
  Select,
} from "@/components/foundations";
import {
  addReportCollaboratorAction,
  escalateReportToCounselorAction,
} from "@/features/reports/actions";
import type { StaffReportDetail } from "@/features/reports/types";
import { useLocale } from "@/lib/i18n/context";
import { useReportAction } from "./use-report-action";

interface ReportStaffProps {
  detail: StaffReportDetail;
  isCounselor: boolean;
}

export function ReportStaff({ detail, isCounselor }: ReportStaffProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.reports;
  const [teacherId, setTeacherId] = useState("");
  const { errorMessage, isPending, runAction } = useReportAction();

  const staffNames = [
    detail.routedToCounselor ? copy.counselorBadge : null,
    detail.assignedTeacherName,
    ...detail.collaborators.map((collaborator) => collaborator.fullName),
  ].filter((name) => name !== null);

  function handleAddTeacher(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    runAction(
      () => addReportCollaboratorAction({ reportId: detail.id, teacherId }),
      () => setTeacherId(""),
    );
  }

  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <SectionTitle>{copy.involvedStaffTitle}</SectionTitle>

        <Caption className="block">{copy.involvedStaffHint}</Caption>
      </div>

      <ul className="divide-y divide-border-default border-y border-border-default">
        {staffNames.map((name) => (
          <li key={name} className="py-3">
            <Caption tone="primary" emphasis>
              {name}
            </Caption>
          </li>
        ))}
      </ul>

      {detail.availableTeachers.length > 0 ? (
        <form onSubmit={handleAddTeacher} className="flex items-center gap-3">
          <Select
            required
            aria-label={copy.involveTeacherPlaceholder}
            value={teacherId}
            onChange={(event) => setTeacherId(event.target.value)}
            className="min-w-0 flex-1"
          >
            <option value="">{copy.involveTeacherPlaceholder}</option>

            {detail.availableTeachers.map((teacher) => (
              <option key={teacher.teacherId} value={teacher.teacherId}>
                {teacher.fullName}
                {teacher.isCounselor ? ` (${copy.counselorBadge})` : ""}
              </option>
            ))}
          </Select>

          <Button
            type="submit"
            variant="secondary"
            disabled={isPending || !teacherId}
            className="shrink-0"
          >
            {copy.involveTeacherAction}
          </Button>
        </form>
      ) : null}

      {!detail.routedToCounselor && !isCounselor ? (
        <ConfirmButton
          tone="inherit"
          label={copy.escalateToCounselor}
          question={copy.staff.escalateAsk}
          confirmLabel={copy.escalateToCounselor}
          cancelLabel={dictionary.common.cancel}
          disabled={isPending}
          onConfirm={() =>
            runAction(() => escalateReportToCounselorAction(detail.id))
          }
        />
      ) : null}

      {errorMessage ? <Notice tone="danger">{errorMessage}</Notice> : null}
    </section>
  );
}
