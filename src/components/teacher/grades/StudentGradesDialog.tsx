"use client";

import {
  Caption,
  Dialog,
  DialogContent,
  RowLink,
  RowList,
} from "@/components/foundations";
import type {
  TeacherAssignmentSummary,
  TeacherGradebookRow,
} from "@/features/teacher/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { ScoreText } from "./ScoreText";

interface StudentGradesDialogProps {
  row: TeacherGradebookRow | null;
  assignments: TeacherAssignmentSummary[];
  kkm: number;
  onClose: () => void;
}

export function StudentGradesDialog({
  row,
  assignments,
  kkm,
  onClose,
}: StudentGradesDialogProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.teacher.grades;

  if (!row) {
    return null;
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent
        title={row.fullName}
        description={fillCopy(copy.studentSummary, {
          average: row.averageScore?.toFixed(1) ?? "–",
          graded: row.gradedCount,
          total: assignments.length,
        })}
        closeLabel={dictionary.common.close}
      >
        <RowList>
          {assignments.map((assignment) => (
            <li key={assignment.assignmentId}>
              <RowLink href={`/teacher/assignments/${assignment.assignmentId}`}>
                <Caption
                  tone="primary"
                  className="min-w-0 flex-1 wrap-break-word"
                >
                  {assignment.title}
                </Caption>

                <span className="shrink-0">
                  <ScoreText
                    verbose
                    cell={row.cells[assignment.assignmentId]}
                    kkm={kkm}
                  />
                </span>
              </RowLink>
            </li>
          ))}
        </RowList>
      </DialogContent>
    </Dialog>
  );
}
