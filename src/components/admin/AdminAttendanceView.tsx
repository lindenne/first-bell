"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import {
  Badge,
  Body,
  Button,
  Card,
  CardTitle,
  DataTable,
  EmptyState,
  FilterPills,
  Input,
  InsetPanel,
  Kicker,
  Mono,
  Muted,
  PageTitle,
  SectionTitle,
  Select,
  TableBody,
  TableCell,
  TableEmptyRow,
  TableHead,
  TableHeaderCell,
  TablePagination,
  TableRow,
  TableToolbar,
} from "@/components/foundations";
import type { AdminAttendanceOverview } from "@/features/attendance/types";
import {
  buildAttendanceCsv,
  buildAttendanceFileName,
} from "@/lib/attendance-csv";
import { formatIsoDateLabel, formatMonthLabel } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";

interface AdminAttendanceViewProps {
  initialOverview: AdminAttendanceOverview;
}

const ADMIN_RECAP_PAGE_SIZE = 12;
const ADMIN_SESSIONS_PAGE_SIZE = 8;
const ALPA_ALERT_THRESHOLD = 3;

export function AdminAttendanceView({
  initialOverview,
}: AdminAttendanceViewProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.attendance;
  const teacherCopy = dictionary.teacher;

  const [overview, setOverview] =
    useState<AdminAttendanceOverview>(initialOverview);
  const [selectedClassId, setSelectedClassId] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "flagged">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [sessionsPage, setSessionsPage] = useState(1);
  const [isLoadingMonth, setIsLoadingMonth] = useState(false);

  async function handleMonthChange(nextMonth: string) {
    setIsLoadingMonth(true);
    setCurrentPage(1);
    setSessionsPage(1);

    try {
      const response = await fetch(
        `/api/admin/attendance?month=${encodeURIComponent(nextMonth)}`,
        { cache: "no-store" },
      );
      if (response.ok) {
        const nextOverview = (await response.json()) as AdminAttendanceOverview;
        setOverview(nextOverview);
      }
    } finally {
      setIsLoadingMonth(false);
    }
  }

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const classScopedStudents =
    selectedClassId === "all"
      ? overview.studentRows
      : overview.studentRows.filter(
          (rowItem) => rowItem.classId === selectedClassId,
        );

  const flaggedCount = classScopedStudents.filter(
    (rowItem) => rowItem.absentCount >= ALPA_ALERT_THRESHOLD,
  ).length;

  const filteredStudents = classScopedStudents.filter((rowItem) => {
    const matchesFlag =
      statusFilter === "all" || rowItem.absentCount >= ALPA_ALERT_THRESHOLD;
    const matchesSearch =
      normalizedQuery.length === 0 ||
      rowItem.studentName.toLowerCase().includes(normalizedQuery) ||
      rowItem.studentUsername.toLowerCase().includes(normalizedQuery);

    return matchesFlag && matchesSearch;
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredStudents.length / ADMIN_RECAP_PAGE_SIZE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const visibleStudents = filteredStudents.slice(
    (safePage - 1) * ADMIN_RECAP_PAGE_SIZE,
    safePage * ADMIN_RECAP_PAGE_SIZE,
  );

  const filteredSessions =
    selectedClassId === "all"
      ? overview.recentSessions
      : overview.recentSessions.filter(
          (sessionItem) => sessionItem.classId === selectedClassId,
        );

  const totalSessionsPages = Math.max(
    1,
    Math.ceil(filteredSessions.length / ADMIN_SESSIONS_PAGE_SIZE),
  );
  const safeSessionsPage = Math.min(sessionsPage, totalSessionsPages);
  const visibleSessions = filteredSessions.slice(
    (safeSessionsPage - 1) * ADMIN_SESSIONS_PAGE_SIZE,
    safeSessionsPage * ADMIN_SESSIONS_PAGE_SIZE,
  );

  const filterOptions: Array<{ value: "all" | "flagged"; label: string }> = [
    {
      value: "all",
      label: `${dictionary.common.all} (${classScopedStudents.length})`,
    },
    {
      value: "flagged",
      label: `${copy.flaggedStudentsLabel} (${flaggedCount})`,
    },
  ];

  function handleExportCsv() {
    const scopeName =
      selectedClassId === "all"
        ? "All_Classes"
        : (overview.classSummaries.find(
            (classItem) => classItem.classId === selectedClassId,
          )?.className ?? "Class");

    const csvContent = buildAttendanceCsv({
      rows: filteredStudents,
      includeClassColumn: true,
      headers: {
        nis: "NIS",
        studentName: teacherCopy.studentColumn,
        className: dictionary.admin.classColumn,
        present: copy.statusPresent,
        sick: copy.statusSick,
        excused: copy.statusExcused,
        absent: copy.statusAbsent,
        totalSessions: copy.sessionsRecordedLabel,
        attendanceRate: copy.attendanceRateColumn,
      },
    });

    const csvBlob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const downloadUrl = URL.createObjectURL(csvBlob);
    const downloadLink = document.createElement("a");
    downloadLink.href = downloadUrl;
    downloadLink.download = buildAttendanceFileName(scopeName, overview.month);
    document.body.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();
    URL.revokeObjectURL(downloadUrl);
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <Kicker>{dictionary.admin.kicker}</Kicker>
          <PageTitle>{copy.adminTitle}</PageTitle>
          <Muted>{copy.adminSubtitle}</Muted>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            compact
            fullWidth={false}
            aria-label={copy.monthLabel}
            value={overview.month}
            disabled={isLoadingMonth}
            onChange={(event) => void handleMonthChange(event.target.value)}
            className="min-w-36"
          >
            {overview.availableMonths.map((monthKey) => (
              <option key={monthKey} value={monthKey}>
                {formatMonthLabel(monthKey, locale)}
              </option>
            ))}
          </Select>

          <Select
            compact
            fullWidth={false}
            aria-label={dictionary.admin.classColumn}
            value={selectedClassId}
            onChange={(event) => {
              setSelectedClassId(event.target.value);
              setCurrentPage(1);
              setSessionsPage(1);
            }}
            className="min-w-28"
          >
            <option value="all">{copy.allClassesOption}</option>
            {overview.classSummaries.map((classItem) => (
              <option key={classItem.classId} value={classItem.classId}>
                {classItem.className}
              </option>
            ))}
          </Select>

          <Button
            size="sm"
            variant="secondary"
            onClick={handleExportCsv}
            className="shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{teacherCopy.exportCsvAction}</span>
          </Button>
        </div>
      </header>

      <section className="space-y-3">
        <SectionTitle size="sm">{copy.classOverviewTitle}</SectionTitle>

        {overview.classSummaries.length === 0 ? (
          <EmptyState
            title={copy.noSessionsTitle}
            description={copy.noSessionsDescription}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {overview.classSummaries.map((classItem) => (
              <Card key={classItem.classId} className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle size="sm">
                      {dictionary.admin.classColumn} {classItem.className}
                    </CardTitle>
                    <Muted size="sm">
                      {classItem.homeroomTeacherName ??
                        dictionary.admin.unassigned}
                    </Muted>
                  </div>

                  {classItem.attendanceRate !== null ? (
                    <Badge
                      tone={classItem.attendanceRate >= 80 ? "green" : "orange"}
                      mono
                    >
                      {classItem.attendanceRate}%
                    </Badge>
                  ) : (
                    <Badge tone="neutral" mono>
                      —
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Mono>
                    {classItem.sessionCount} {copy.sessionsRecordedLabel}
                  </Mono>

                  {classItem.flaggedStudentCount > 0 ? (
                    <Badge tone="danger" mono>
                      {classItem.flaggedStudentCount} ·{" "}
                      {copy.flaggedStudentsLabel}
                    </Badge>
                  ) : null}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <Card padded={false} className="overflow-hidden">
        <TableToolbar>
          <FilterPills
            options={filterOptions}
            value={statusFilter}
            onChange={(nextFilter) => {
              setStatusFilter(nextFilter);
              setCurrentPage(1);
            }}
          />

          <Input
            type="search"
            compact
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setCurrentPage(1);
            }}
            placeholder={teacherCopy.searchStudentPlaceholder}
            className="w-full sm:w-64"
          />
        </TableToolbar>

        <div className="hidden sm:block">
          <DataTable>
            <TableHead subtle>
              <TableHeaderCell>{teacherCopy.studentColumn}</TableHeaderCell>
              <TableHeaderCell>{dictionary.admin.classColumn}</TableHeaderCell>
              <TableHeaderCell align="center">{copy.codePresent}</TableHeaderCell>
              <TableHeaderCell align="center">{copy.codeSick}</TableHeaderCell>
              <TableHeaderCell align="center">{copy.codeExcused}</TableHeaderCell>
              <TableHeaderCell align="center">{copy.codeAbsent}</TableHeaderCell>
              <TableHeaderCell align="right">
                {copy.attendanceRateColumn}
              </TableHeaderCell>
            </TableHead>

            <TableBody>
              {visibleStudents.length === 0 ? (
                <TableEmptyRow
                  colSpan={7}
                  message={teacherCopy.noMatchingStudents}
                />
              ) : (
                visibleStudents.map((rowItem) => (
                  <TableRow key={rowItem.studentId}>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-2">
                        <div>
                          <Body className="font-medium">
                            {rowItem.studentName}
                          </Body>
                          <Mono>{rowItem.studentUsername}</Mono>
                        </div>

                        {rowItem.absentCount >= ALPA_ALERT_THRESHOLD ? (
                          <Badge tone="danger" mono>
                            {rowItem.absentCount} {copy.alpaAlertBadge}
                          </Badge>
                        ) : null}
                      </div>
                    </TableCell>

                    <TableCell>
                      <Mono>{rowItem.className}</Mono>
                    </TableCell>

                    <TableCell align="center">
                      <Mono>{rowItem.presentCount}</Mono>
                    </TableCell>

                    <TableCell align="center">
                      <Mono>{rowItem.sickCount}</Mono>
                    </TableCell>

                    <TableCell align="center">
                      <Mono>{rowItem.excusedCount}</Mono>
                    </TableCell>

                    <TableCell align="center">
                      {rowItem.absentCount > 0 ? (
                        <Badge tone="danger" mono>
                          {rowItem.absentCount}
                        </Badge>
                      ) : (
                        <Mono>0</Mono>
                      )}
                    </TableCell>

                    <TableCell align="right">
                      {rowItem.attendanceRate !== null ? (
                        <Badge
                          tone={
                            rowItem.attendanceRate >= 80 ? "green" : "orange"
                          }
                          mono
                        >
                          {rowItem.attendanceRate}%
                        </Badge>
                      ) : (
                        <Muted size="sm">—</Muted>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </DataTable>
        </div>

        <div className="divide-y divide-border-default sm:hidden">
          {visibleStudents.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <Muted>{teacherCopy.noMatchingStudents}</Muted>
            </div>
          ) : (
            visibleStudents.map((rowItem) => (
              <div
                key={rowItem.studentId}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <Body className="truncate font-medium">
                      {rowItem.studentName}
                    </Body>
                    <Mono>{rowItem.className}</Mono>
                  </div>

                  <Mono>
                    {copy.codePresent}:{rowItem.presentCount} · {copy.codeSick}:
                    {rowItem.sickCount} · {copy.codeExcused}:
                    {rowItem.excusedCount} · {copy.codeAbsent}:
                    {rowItem.absentCount}
                  </Mono>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {rowItem.absentCount >= ALPA_ALERT_THRESHOLD ? (
                    <Badge tone="danger" mono>
                      {rowItem.absentCount} {copy.alpaAlertBadge}
                    </Badge>
                  ) : null}

                  {rowItem.attendanceRate !== null ? (
                    <Badge
                      tone={rowItem.attendanceRate >= 80 ? "green" : "orange"}
                      mono
                    >
                      {rowItem.attendanceRate}%
                    </Badge>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>

        <TablePagination
          currentPage={safePage}
          totalItems={filteredStudents.length}
          pageSize={ADMIN_RECAP_PAGE_SIZE}
          previousLabel={dictionary.common.previous}
          nextLabel={dictionary.common.next}
          onPageChange={setCurrentPage}
        />
      </Card>

      <Card padded={false} className="overflow-hidden">
        <div className="space-y-3 p-4 sm:p-5">
          <SectionTitle size="sm">{copy.recentSessionsTitle}</SectionTitle>

          {visibleSessions.length === 0 ? (
            <Muted>{copy.noHistoryText}</Muted>
          ) : (
            <div className="space-y-2">
              {visibleSessions.map((sessionItem) => (
                <InsetPanel key={sessionItem.sessionId} className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle size="xs">
                        {sessionItem.className} · {sessionItem.subjectName}
                      </CardTitle>
                      <Mono>
                        {formatIsoDateLabel(sessionItem.sessionDate, locale)}
                      </Mono>
                    </div>

                    <Mono>
                      {copy.codePresent}:{sessionItem.presentCount} ·{" "}
                      {copy.codeSick}:{sessionItem.sickCount} ·{" "}
                      {copy.codeExcused}:{sessionItem.excusedCount} ·{" "}
                      {copy.codeAbsent}:{sessionItem.absentCount}
                    </Mono>
                  </div>

                  <Muted size="sm">
                    {sessionItem.teacherName}
                    {sessionItem.topicNote ? ` · ${sessionItem.topicNote}` : ""}
                  </Muted>
                </InsetPanel>
              ))}
            </div>
          )}
        </div>

        <TablePagination
          currentPage={safeSessionsPage}
          totalItems={filteredSessions.length}
          pageSize={ADMIN_SESSIONS_PAGE_SIZE}
          previousLabel={dictionary.common.previous}
          nextLabel={dictionary.common.next}
          onPageChange={setSessionsPage}
        />
      </Card>
    </div>
  );
}
