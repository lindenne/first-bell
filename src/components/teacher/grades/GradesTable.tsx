"use client";

import {
  Caption,
  DataTable,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableLink,
  TableRow,
  TextButton,
} from "@/components/foundations";
import { isRowBelowKkm } from "@/features/teacher/grade-summary";
import type {
  TeacherAssignmentSummary,
  TeacherGradebookRow,
} from "@/features/teacher/types";
import { useLocale } from "@/lib/i18n/context";
import { ScoreText } from "./ScoreText";

interface GradesTableProps {
  assignments: TeacherAssignmentSummary[];
  rows: TeacherGradebookRow[];
  kkm: number;
  onOpenStudent: (row: TeacherGradebookRow) => void;
}

export function GradesTable({
  assignments,
  rows,
  kkm,
  onOpenStudent,
}: GradesTableProps) {
  const copy = useLocale().dictionary.teacher;

  return (
    <div className="border-y border-border-default">
      <DataTable plain>
        <TableHead plain>
          <TableHeaderCell pinned>{copy.studentColumn}</TableHeaderCell>

          <TableHeaderCell align="right">{copy.averageColumn}</TableHeaderCell>

          {assignments.map((assignment) => (
            <TableHeaderCell key={assignment.assignmentId} align="right">
              <TableLink
                href={`/teacher/assignments/${assignment.assignmentId}`}
                title={assignment.title}
              >
                {assignment.title}
              </TableLink>
            </TableHeaderCell>
          ))}
        </TableHead>

        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.studentId}>
              <TableCell pinned>
                <TextButton onClick={() => onOpenStudent(row)}>
                  {row.fullName}
                </TextButton>
              </TableCell>

              <TableCell align="right">
                <Caption
                  tone={isRowBelowKkm(row, kkm) ? "danger" : "primary"}
                  emphasis
                >
                  {row.averageScore?.toFixed(1) ?? "–"}
                </Caption>
              </TableCell>

              {assignments.map((assignment) => (
                <TableCell key={assignment.assignmentId} align="right">
                  <ScoreText
                    cell={row.cells[assignment.assignmentId]}
                    kkm={kkm}
                  />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </DataTable>
    </div>
  );
}
