"use client";

import {
  Caption,
  DataTable,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  TextButton,
} from "@/components/foundations";
import {
  getWaitingCount,
  isRowBelowKkm,
} from "@/features/teacher/grade-summary";
import type { TeacherGradebookRow } from "@/features/teacher/types";
import { useLocale } from "@/lib/i18n/context";

interface GradesTableProps {
  rows: TeacherGradebookRow[];
  kkm: number;
  onOpenStudent: (row: TeacherGradebookRow) => void;
}

/** One line per student. The scores behind it open from the name. */
export function GradesTable({ rows, kkm, onOpenStudent }: GradesTableProps) {
  const teacherCopy = useLocale().dictionary.teacher;
  const copy = teacherCopy.grades;

  return (
    <div className="border-y border-border-default">
      <DataTable isHeadPinned>
        <TableHead>
          <TableHeaderCell>{teacherCopy.studentColumn}</TableHeaderCell>

          <TableHeaderCell align="right">{copy.gradedColumn}</TableHeaderCell>

          <TableHeaderCell align="right">{copy.toGrade}</TableHeaderCell>

          <TableHeaderCell align="right">{copy.notTurnedIn}</TableHeaderCell>

          <TableHeaderCell align="right">
            {teacherCopy.averageColumn}
          </TableHeaderCell>
        </TableHead>

        <TableBody>
          {rows.map((row) => {
            const waitingCount = getWaitingCount(row);

            return (
              <TableRow key={row.studentId}>
                <TableCell>
                  <TextButton onClick={() => onOpenStudent(row)}>
                    {row.fullName}
                  </TextButton>
                </TableCell>

                <TableCell align="right">
                  <Caption>{row.gradedCount}</Caption>
                </TableCell>

                <TableCell align="right">
                  <Caption
                    tone={waitingCount > 0 ? "primary" : "secondary"}
                    emphasis={waitingCount > 0}
                  >
                    {waitingCount}
                  </Caption>
                </TableCell>

                <TableCell align="right">
                  <Caption>{row.missingCount}</Caption>
                </TableCell>

                <TableCell align="right">
                  <Caption
                    tone={isRowBelowKkm(row, kkm) ? "danger" : "primary"}
                    emphasis
                  >
                    {row.averageScore?.toFixed(1) ?? "–"}
                  </Caption>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </DataTable>
    </div>
  );
}
