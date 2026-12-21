"use client";

import { ArrowRight, ChevronRight, Download } from "lucide-react";
import { useState } from "react";
import {
  Badge,
  Body,
  Button,
  Card,
  CardLink,
  CardTitle,
  DataTable,
  Dialog,
  DialogContent,
  Divider,
  EmptyState,
  FilterPills,
  Input,
  InsetPanel,
  Label,
  Mono,
  Muted,
  TableBody,
  TableCell,
  TableEmptyRow,
  TableHead,
  TableHeaderCell,
  TablePagination,
  TableRow,
  TableToolbar,
} from "@/components/foundations";
import type {
  TeacherAssignmentSummary,
  TeacherGradebookRow,
} from "@/features/teacher/types";
import {
  buildGradebookCsv,
  buildGradebookFileName,
} from "@/lib/gradebook-csv";
import { useLocale } from "@/lib/i18n/context";

interface TeacherGradebookTabProps {
  className: string;
  subjectCode: string;
  assignments: TeacherAssignmentSummary[];
  rows: TeacherGradebookRow[];
}

type GradebookFilter = "all" | "has_missing" | "below_kkm";

const GRADEBOOK_PAGE_SIZE = 12;

export function TeacherGradebookTab({
  className,
  subjectCode,
  assignments,
  rows,
}: TeacherGradebookTabProps) {
  const { dictionary } = useLocale();
  const teacherCopy = dictionary.teacher;

  const [filterMode, setFilterMode] = useState<GradebookFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [kkmValue, setKkmValue] = useState("75");
  const [selectedStudent, setSelectedStudent] =
    useState<TeacherGradebookRow | null>(null);

  const parsedKkm = Number.parseFloat(kkmValue);
  const kkmThreshold = Number.isFinite(parsedKkm) ? parsedKkm : 75;

  // Order assignments chronologically so earlier tasks appear first in breakdowns and CSV exports.
  const orderedAssignments = [...assignments].reverse();

  const totalSlots = rows.length * orderedAssignments.length;
  const totalGraded = rows.reduce(
    (runningCount, rowItem) => runningCount + rowItem.gradedCount,
    0,
  );
  const totalMissing = rows.reduce(
    (runningCount, rowItem) => runningCount + rowItem.missingCount,
    0,
  );

  const gradedStudents = rows.filter((rowItem) => rowItem.averageScore !== null);
  const classAverage =
    gradedStudents.length > 0
      ? gradedStudents.reduce(
          (runningSum, rowItem) => runningSum + (rowItem.averageScore ?? 0),
          0,
        ) / gradedStudents.length
      : null;

  const hasMissingCount = rows.filter(
    (rowItem) => rowItem.missingCount > 0,
  ).length;
  const belowKkmCount = rows.filter(
    (rowItem) =>
      rowItem.averageScore !== null && rowItem.averageScore < kkmThreshold,
  ).length;

  const filterOptions: Array<{ value: GradebookFilter; label: string }> = [
    { value: "all", label: `${dictionary.common.all} (${rows.length})` },
    {
      value: "has_missing",
      label: `${teacherCopy.filterHasMissing} (${hasMissingCount})`,
    },
    {
      value: "below_kkm",
      label: `${teacherCopy.filterBelowThreshold} (${belowKkmCount})`,
    },
  ];

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredRows = rows.filter((rowItem) => {
    const matchesFilter =
      filterMode === "all" ||
      (filterMode === "has_missing" && rowItem.missingCount > 0) ||
      (filterMode === "below_kkm" &&
        rowItem.averageScore !== null &&
        rowItem.averageScore < kkmThreshold);

    const matchesSearch =
      normalizedQuery.length === 0 ||
      rowItem.fullName.toLowerCase().includes(normalizedQuery) ||
      rowItem.username.toLowerCase().includes(normalizedQuery);

    return matchesFilter && matchesSearch;
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRows.length / GRADEBOOK_PAGE_SIZE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const visibleRows = filteredRows.slice(
    (safePage - 1) * GRADEBOOK_PAGE_SIZE,
    safePage * GRADEBOOK_PAGE_SIZE,
  );

  function handleExportCsv() {
    const csvContent = buildGradebookCsv({
      assignments: orderedAssignments,
      rows,
      headers: {
        nis: "NIS",
        studentName: teacherCopy.studentColumn,
        missingCount: teacherCopy.missingTotalLabel,
        average: teacherCopy.averageColumn,
        submittedLabel: teacherCopy.turnedIn,
        missingLabel: teacherCopy.missing,
      },
    });

    const csvBlob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const downloadUrl = URL.createObjectURL(csvBlob);
    const downloadLink = document.createElement("a");
    downloadLink.href = downloadUrl;
    downloadLink.download = buildGradebookFileName(className, subjectCode);
    document.body.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();
    URL.revokeObjectURL(downloadUrl);
  }

  if (orderedAssignments.length === 0 || rows.length === 0) {
    return (
      <EmptyState
        title={teacherCopy.emptyGradebookTitle}
        description={teacherCopy.emptyGradebookDescription}
      />
    );
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <CardTitle size="sm">{teacherCopy.gradesTab}</CardTitle>

          <Button size="sm" variant="secondary" onClick={handleExportCsv}>
            <Download className="h-3.5 w-3.5" />
            <span>{teacherCopy.exportCsvAction}</span>
          </Button>
        </div>

        <Divider />

        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <InsetPanel className="space-y-0.5 p-2.5 sm:p-3.5">
            <Muted size="sm">{teacherCopy.classAverageLabel}</Muted>
            <CardTitle size="lg">
              {classAverage !== null ? classAverage.toFixed(1) : "—"}
            </CardTitle>
          </InsetPanel>

          <InsetPanel className="space-y-0.5 p-2.5 sm:p-3.5">
            <Muted size="sm">{teacherCopy.gradedCellsLabel}</Muted>
            <CardTitle size="lg">
              {totalGraded} / {totalSlots}
            </CardTitle>
          </InsetPanel>

          <InsetPanel className="space-y-0.5 p-2.5 sm:p-3.5">
            <Muted size="sm">{teacherCopy.missingTotalLabel}</Muted>
            <CardTitle size="lg">{totalMissing}</CardTitle>
          </InsetPanel>
        </div>
      </Card>

      <Card padded={false} className="overflow-hidden">
        <TableToolbar>
          <FilterPills
            options={filterOptions}
            value={filterMode}
            onChange={(nextMode) => {
              setFilterMode(nextMode);
              setCurrentPage(1);
            }}
          />

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div className="flex shrink-0 items-center gap-1.5">
              <Label htmlFor="gradebook-kkm">{teacherCopy.kkmLabel}</Label>

              <Input
                id="gradebook-kkm"
                type="number"
                compact
                min={0}
                max={100}
                value={kkmValue}
                onChange={(event) => {
                  setKkmValue(event.target.value);
                  setCurrentPage(1);
                }}
                className="w-20 px-2.5"
              />
            </div>

            <Input
              type="search"
              compact
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setCurrentPage(1);
              }}
              placeholder={teacherCopy.searchStudentPlaceholder}
              className="min-w-44 flex-1 sm:w-64 sm:flex-none"
            />
          </div>
        </TableToolbar>

        <div className="hidden sm:block">
          <DataTable>
            <TableHead subtle>
              <TableHeaderCell>{teacherCopy.studentColumn}</TableHeaderCell>

              <TableHeaderCell align="center">
                {teacherCopy.gradedCellsLabel}
              </TableHeaderCell>

              <TableHeaderCell align="center">
                {teacherCopy.missingColumn}
              </TableHeaderCell>

              <TableHeaderCell align="right">
                {teacherCopy.averageColumn}
              </TableHeaderCell>

              <TableHeaderCell align="right">
                {teacherCopy.actionColumn}
              </TableHeaderCell>
            </TableHead>

            <TableBody>
              {visibleRows.length === 0 ? (
                <TableEmptyRow
                  colSpan={5}
                  message={teacherCopy.noMatchingStudents}
                />
              ) : (
                visibleRows.map((rowItem) => {
                  const isBelowKkm =
                    rowItem.averageScore !== null &&
                    rowItem.averageScore < kkmThreshold;

                  return (
                    <TableRow key={rowItem.studentId}>
                      <TableCell>
                        <div className="space-y-0.5">
                          <Body className="font-medium">
                            {rowItem.fullName}
                          </Body>
                          <Mono>{rowItem.username}</Mono>
                        </div>
                      </TableCell>

                      <TableCell align="center">
                        <Mono>
                          {rowItem.gradedCount} / {orderedAssignments.length}
                        </Mono>
                      </TableCell>

                      <TableCell align="center">
                        {rowItem.missingCount > 0 ? (
                          <Badge tone="orange" mono>
                            {rowItem.missingCount}
                          </Badge>
                        ) : (
                          <Mono>0</Mono>
                        )}
                      </TableCell>

                      <TableCell align="right">
                        {rowItem.averageScore !== null ? (
                          <Badge tone={isBelowKkm ? "danger" : "green"} mono>
                            {rowItem.averageScore.toFixed(1)}
                          </Badge>
                        ) : (
                          <Muted size="sm">—</Muted>
                        )}
                      </TableCell>

                      <TableCell align="right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setSelectedStudent(rowItem)}
                        >
                          <span>{teacherCopy.detailsAction}</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </DataTable>
        </div>

        <div className="divide-y divide-border-default sm:hidden">
          {visibleRows.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <Muted>{teacherCopy.noMatchingStudents}</Muted>
            </div>
          ) : (
            visibleRows.map((rowItem) => {
              const isBelowKkm =
                rowItem.averageScore !== null &&
                rowItem.averageScore < kkmThreshold;

              return (
                <div
                  key={rowItem.studentId}
                  className="flex items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="min-w-0 space-y-1">
                    <Body className="truncate font-medium">
                      {rowItem.fullName}
                    </Body>

                    <div className="flex flex-wrap items-center gap-2">
                      <Mono>{rowItem.username}</Mono>

                      <Muted size="sm">
                        {rowItem.gradedCount}/{orderedAssignments.length}{" "}
                        {teacherCopy.gradedLabel.toLowerCase()}
                      </Muted>

                      {rowItem.missingCount > 0 ? (
                        <Badge tone="orange" mono>
                          {rowItem.missingCount} {teacherCopy.missingColumn}
                        </Badge>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {rowItem.averageScore !== null ? (
                      <Badge tone={isBelowKkm ? "danger" : "green"} mono>
                        {rowItem.averageScore.toFixed(1)}
                      </Badge>
                    ) : (
                      <Muted size="sm">—</Muted>
                    )}

                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={teacherCopy.detailsAction}
                      onClick={() => setSelectedStudent(rowItem)}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <TablePagination
          currentPage={safePage}
          totalItems={filteredRows.length}
          pageSize={GRADEBOOK_PAGE_SIZE}
          previousLabel={dictionary.common.previous}
          nextLabel={dictionary.common.next}
          onPageChange={setCurrentPage}
        />
      </Card>

      <Dialog
        open={selectedStudent !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setSelectedStudent(null);
          }
        }}
      >
        <DialogContent
          title={selectedStudent?.fullName ?? teacherCopy.gradeBreakdownTitle}
          description={
            selectedStudent ? `NIS ${selectedStudent.username}` : undefined
          }
          closeLabel={dictionary.common.close}
        >
          {selectedStudent ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {selectedStudent.averageScore !== null ? (
                  <Badge
                    tone={
                      selectedStudent.averageScore < kkmThreshold
                        ? "danger"
                        : "green"
                    }
                    mono
                  >
                    {teacherCopy.averageColumn}:{" "}
                    {selectedStudent.averageScore.toFixed(1)}
                  </Badge>
                ) : null}

                <Badge tone="blue" mono>
                  {selectedStudent.gradedCount}/{orderedAssignments.length}{" "}
                  {teacherCopy.gradedCellsLabel}
                </Badge>

                {selectedStudent.missingCount > 0 ? (
                  <Badge tone="orange" mono>
                    {selectedStudent.missingCount}{" "}
                    {teacherCopy.missingTotalLabel}
                  </Badge>
                ) : null}
              </div>

              <Divider />

              <div className="max-h-[55vh] space-y-2 overflow-y-auto pr-1">
                {orderedAssignments.map((assignmentItem) => {
                  const cell =
                    selectedStudent.cells[assignmentItem.assignmentId];

                  return (
                    <CardLink
                      key={assignmentItem.assignmentId}
                      href={`/teacher/assignments/${assignmentItem.assignmentId}`}
                      compact
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <Body className="truncate font-medium">
                          {assignmentItem.title}
                        </Body>

                        <Muted size="sm">
                          {dictionary.student.maxScoreLabel}:{" "}
                          {assignmentItem.maxScore}
                        </Muted>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {cell?.status === "graded" && cell.score !== null ? (
                          <Badge
                            tone={
                              cell.score < kkmThreshold ? "orange" : "green"
                            }
                            mono
                          >
                            {cell.score}/{cell.maxScore}
                          </Badge>
                        ) : cell?.status === "submitted" ? (
                          <Badge tone="blue">{teacherCopy.turnedIn}</Badge>
                        ) : (
                          <Badge tone="neutral">{teacherCopy.missing}</Badge>
                        )}

                        <ArrowRight className="h-3.5 w-3.5 text-ink-secondary" />
                      </div>
                    </CardLink>
                  );
                })}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
