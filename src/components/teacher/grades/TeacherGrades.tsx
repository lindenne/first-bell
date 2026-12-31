"use client";

import { useState } from "react";
import {
  Button,
  Caption,
  EditorialTitle,
  FilterRow,
  Input,
  Label,
  Notice,
  RowButton,
  RowList,
  Select,
} from "@/components/foundations";
import {
  isRowBelowKkm,
  sortGradebook,
  summarizeGradebook,
} from "@/features/teacher/grade-summary";
import type {
  GradebookSort,
  TeacherAssignmentSummary,
  TeacherGradebookRow,
} from "@/features/teacher/types";
import { downloadCsv } from "@/lib/csv-download";
import {
  buildGradebookCsv,
  buildGradebookFileName,
} from "@/lib/gradebook-csv";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { GradesTable } from "./GradesTable";
import { StudentGradesDialog } from "./StudentGradesDialog";

interface TeacherGradesProps {
  className: string;
  subjectCode: string;
  assignments: TeacherAssignmentSummary[];
  rows: TeacherGradebookRow[];
}

type GradesFilter = "all" | "missing" | "below_kkm";

const SORT_OPTIONS: GradebookSort[] = [
  "name",
  "lowest_average",
  "most_missing",
];

const DEFAULT_KKM = 75;

export function TeacherGrades({
  className,
  subjectCode,
  assignments,
  rows,
}: TeacherGradesProps) {
  const { dictionary } = useLocale();
  const teacherCopy = dictionary.teacher;
  const copy = teacherCopy.grades;

  const [filter, setFilter] = useState<GradesFilter>("all");
  const [sort, setSort] = useState<GradebookSort>("name");
  const [kkmText, setKkmText] = useState(String(DEFAULT_KKM));
  const [openRow, setOpenRow] = useState<TeacherGradebookRow | null>(null);

  const kkm = kkmText.trim() === "" ? DEFAULT_KKM : Number(kkmText);
  const summary = summarizeGradebook(rows);
  const rowsByFilter: Record<GradesFilter, TeacherGradebookRow[]> = {
    all: rows,
    missing: rows.filter((row) => row.missingCount > 0),
    below_kkm: rows.filter((row) => isRowBelowKkm(row, kkm)),
  };
  const visibleRows = sortGradebook(rowsByFilter[filter], sort);

  function handleExport() {
    const csvContent = buildGradebookCsv({
      assignments: assignments.toReversed(),
      rows,
      headers: {
        nis: "NIS",
        studentName: teacherCopy.studentColumn,
        missingCount: copy.notTurnedIn,
        average: teacherCopy.averageColumn,
        submittedLabel: teacherCopy.turnedIn,
        missingLabel: copy.notTurnedIn,
      },
    });

    downloadCsv(csvContent, buildGradebookFileName(className, subjectCode));
  }

  if (assignments.length === 0 || rows.length === 0) {
    return <Notice>{copy.empty}</Notice>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <EditorialTitle>
            {summary.average === null
              ? copy.noAverage
              : fillCopy(copy.classAverage, {
                  average: summary.average.toFixed(1),
                })}
          </EditorialTitle>

          <Caption className="block">
            {fillCopy(copy.classSummary, {
              graded: summary.gradedCount,
              waiting: summary.waitingCount,
              missing: summary.missingCount,
            })}
          </Caption>
        </div>

        <div className="flex items-center gap-3">
          <Label htmlFor="grades-kkm">{teacherCopy.kkmLabel}</Label>

          <Input
            id="grades-kkm"
            type="number"
            min={0}
            max={100}
            value={kkmText}
            onChange={(event) => setKkmText(event.target.value)}
            className="max-w-20"
          />

          <Button variant="secondary" onClick={handleExport}>
            {teacherCopy.exportCsvAction}
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <FilterRow
          label={copy.filterLabel}
          options={[
            { value: "all", label: dictionary.common.all, count: rows.length },
            {
              value: "missing",
              label: copy.filterMissing,
              count: rowsByFilter.missing.length,
            },
            {
              value: "below_kkm",
              label: copy.filterBelowKkm,
              count: rowsByFilter.below_kkm.length,
            },
          ]}
          value={filter}
          onChange={setFilter}
        />

        <div className="flex items-center gap-3">
          <Label htmlFor="grades-sort">{copy.sortLabel}</Label>

          <Select
            id="grades-sort"
            value={sort}
            onChange={(event) => setSort(event.target.value as GradebookSort)}
            className="min-w-0"
          >
            {SORT_OPTIONS.map((sortOption) => (
              <option key={sortOption} value={sortOption}>
                {copy.sortOptions[sortOption]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {visibleRows.length === 0 ? (
        <Notice>{teacherCopy.noMatchingStudents}</Notice>
      ) : (
        <>
          <div className="hidden sm:block">
            <GradesTable
              rows={visibleRows}
              kkm={kkm}
              onOpenStudent={setOpenRow}
            />
          </div>

          <div className="sm:hidden">
            <RowList>
              {visibleRows.map((row) => (
                <li key={row.studentId}>
                  <RowButton onClick={() => setOpenRow(row)}>
                    <span className="min-w-0 flex-1">
                      <Caption tone="primary" emphasis className="block truncate">
                        {row.fullName}
                      </Caption>

                      <Caption className="block">
                        {sort === "most_missing"
                          ? fillCopy(copy.missingOfTotal, {
                              missing: row.missingCount,
                              total: assignments.length,
                            })
                          : fillCopy(copy.gradedOfTotal, {
                              graded: row.gradedCount,
                              total: assignments.length,
                            })}
                      </Caption>
                    </span>

                    <Caption
                      tone={isRowBelowKkm(row, kkm) ? "danger" : "primary"}
                      emphasis
                      className="shrink-0"
                    >
                      {row.averageScore?.toFixed(1) ?? "–"}
                    </Caption>
                  </RowButton>
                </li>
              ))}
            </RowList>
          </div>
        </>
      )}

      <StudentGradesDialog
        row={openRow}
        assignments={assignments}
        kkm={kkm}
        onClose={() => setOpenRow(null)}
      />
    </div>
  );
}
