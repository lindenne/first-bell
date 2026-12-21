"use client";

import { Check, Download, RotateCcw } from "lucide-react";
import { useState, useTransition } from "react";
import {
  Badge,
  Body,
  Button,
  Card,
  CardTitle,
  DataTable,
  Divider,
  EmptyState,
  FilterPills,
  FormField,
  FormMessage,
  Input,
  InsetPanel,
  Mono,
  Muted,
  SectionTitle,
  Select,
  StatusPills,
  TableBody,
  TableCell,
  TableEmptyRow,
  TableHead,
  TableHeaderCell,
  TablePagination,
  TableRow,
  TableToolbar,
  type StatusPillOption,
} from "@/components/foundations";
import { saveAttendanceSessionAction } from "@/features/attendance/actions";
import type {
  AttendanceStatus,
  TeacherClassAttendancePayload,
} from "@/features/attendance/types";
import type { TeacherRosterStudent } from "@/features/teacher/types";
import {
  buildAttendanceCsv,
  buildAttendanceFileName,
} from "@/lib/attendance-csv";
import { formatIsoDateLabel, formatMonthLabel } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";

interface TeacherAttendanceTabProps {
  roster: TeacherRosterStudent[];
  initialAttendance: TeacherClassAttendancePayload;
}

type AttendanceViewMode = "roll_call" | "recap";

interface StudentDraft {
  status: AttendanceStatus;
  note: string;
}

const RECAP_PAGE_SIZE = 12;
const SESSIONS_PAGE_SIZE = 6;
const ALPA_ALERT_THRESHOLD = 3;

function buildDraftMapForDate(
  roster: TeacherRosterStudent[],
  recordsByDate: TeacherClassAttendancePayload["recordsByDate"],
  sessionDate: string,
): Record<string, StudentDraft> {
  const existingForDate = recordsByDate[sessionDate]?.statuses ?? {};
  const nextDrafts: Record<string, StudentDraft> = {};

  for (const student of roster) {
    const existing = existingForDate[student.studentId];
    nextDrafts[student.studentId] = existing
      ? { status: existing.status, note: existing.note }
      : { status: "present", note: "" };
  }

  return nextDrafts;
}

export function TeacherAttendanceTab({
  roster,
  initialAttendance,
}: TeacherAttendanceTabProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.attendance;
  const teacherCopy = dictionary.teacher;

  const [attendance, setAttendance] =
    useState<TeacherClassAttendancePayload>(initialAttendance);
  const [viewMode, setViewMode] = useState<AttendanceViewMode>("roll_call");
  const [selectedDate, setSelectedDate] = useState(initialAttendance.todayDate);
  const [topicNote, setTopicNote] = useState(
    initialAttendance.recordsByDate[initialAttendance.todayDate]?.topicNote ??
      "",
  );
  const [draftsByStudent, setDraftsByStudent] = useState<
    Record<string, StudentDraft>
  >(() =>
    buildDraftMapForDate(
      roster,
      initialAttendance.recordsByDate,
      initialAttendance.todayDate,
    ),
  );
  const [recapSearch, setRecapSearch] = useState("");
  const [recapPage, setRecapPage] = useState(1);
  const [sessionsPage, setSessionsPage] = useState(1);
  const [isLoadingMonth, setIsLoadingMonth] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const statusOptions: Array<StatusPillOption<AttendanceStatus>> = [
    {
      value: "present",
      label: copy.codePresent,
      title: copy.statusPresent,
      tone: "green",
    },
    {
      value: "sick",
      label: copy.codeSick,
      title: copy.statusSick,
      tone: "blue",
    },
    {
      value: "excused",
      label: copy.codeExcused,
      title: copy.statusExcused,
      tone: "orange",
    },
    {
      value: "absent",
      label: copy.codeAbsent,
      title: copy.statusAbsent,
      tone: "danger",
    },
  ];

  const modeOptions: Array<{ value: AttendanceViewMode; label: string }> = [
    { value: "roll_call", label: copy.rollCallMode },
    { value: "recap", label: copy.recapMode },
  ];

  function loadDateDraft(
    nextDate: string,
    sourceRecords = attendance.recordsByDate,
  ) {
    setSelectedDate(nextDate);
    setTopicNote(sourceRecords[nextDate]?.topicNote ?? "");
    setDraftsByStudent(buildDraftMapForDate(roster, sourceRecords, nextDate));
    setStatusMessage(null);
    setErrorMessage(null);
  }

  function handleResetAllPresent() {
    const nextDrafts: Record<string, StudentDraft> = {};
    for (const student of roster) {
      nextDrafts[student.studentId] = { status: "present", note: "" };
    }

    setDraftsByStudent(nextDrafts);
    setStatusMessage(null);
  }

  function updateStudentStatus(studentId: string, nextStatus: AttendanceStatus) {
    setDraftsByStudent((current) => ({
      ...current,
      [studentId]: {
        status: nextStatus,
        note: nextStatus === "present" ? "" : (current[studentId]?.note ?? ""),
      },
    }));
    setStatusMessage(null);
  }

  function updateStudentNote(studentId: string, nextNote: string) {
    setDraftsByStudent((current) => ({
      ...current,
      [studentId]: {
        status: current[studentId]?.status ?? "present",
        note: nextNote,
      },
    }));
    setStatusMessage(null);
  }

  async function refreshAttendancePayload(monthToLoad: string) {
    setIsLoadingMonth(true);
    try {
      const response = await fetch(
        `/api/attendance?classSubjectId=${encodeURIComponent(attendance.classSubjectId)}&month=${encodeURIComponent(monthToLoad)}`,
        { cache: "no-store" },
      );
      if (!response.ok) {
        return null;
      }

      const nextPayload =
        (await response.json()) as TeacherClassAttendancePayload;
      setAttendance(nextPayload);

      return nextPayload;
    } finally {
      setIsLoadingMonth(false);
    }
  }

  function handleSaveAttendance() {
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await saveAttendanceSessionAction({
        classSubjectId: attendance.classSubjectId,
        sessionDate: selectedDate,
        topicNote,
        entries: roster.map((student) => ({
          studentId: student.studentId,
          status: draftsByStudent[student.studentId]?.status ?? "present",
          note: draftsByStudent[student.studentId]?.note ?? "",
        })),
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to save attendance.");

        return;
      }

      const refreshed = await refreshAttendancePayload(selectedDate.slice(0, 7));
      if (refreshed) {
        setDraftsByStudent(
          buildDraftMapForDate(roster, refreshed.recordsByDate, selectedDate),
        );
      }

      setStatusMessage(copy.savedMessage);
    });
  }

  async function handleMonthChange(nextMonth: string) {
    setRecapPage(1);
    setSessionsPage(1);
    await refreshAttendancePayload(nextMonth);
  }

  function handleExportCsv() {
    const csvContent = buildAttendanceCsv({
      rows: attendance.recapRows,
      headers: {
        nis: "NIS",
        studentName: teacherCopy.studentColumn,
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
    downloadLink.download = buildAttendanceFileName(
      `${attendance.className}_${attendance.subjectCode}`,
      attendance.month,
    );
    document.body.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();
    URL.revokeObjectURL(downloadUrl);
  }

  if (roster.length === 0) {
    return (
      <EmptyState
        title={copy.noSessionsTitle}
        description={dictionary.common.noData}
      />
    );
  }

  let presentTotal = 0;
  let sickTotal = 0;
  let excusedTotal = 0;
  let absentTotal = 0;

  for (const student of roster) {
    const status = draftsByStudent[student.studentId]?.status ?? "present";
    if (status === "present") {
      presentTotal += 1;
    } else if (status === "sick") {
      sickTotal += 1;
    } else if (status === "excused") {
      excusedTotal += 1;
    } else if (status === "absent") {
      absentTotal += 1;
    }
  }

  const isDateAlreadyRecorded = Boolean(attendance.recordsByDate[selectedDate]);

  const normalizedSearch = recapSearch.trim().toLowerCase();
  const filteredRecapRows = attendance.recapRows.filter(
    (rowItem) =>
      normalizedSearch.length === 0 ||
      rowItem.studentName.toLowerCase().includes(normalizedSearch) ||
      rowItem.studentUsername.toLowerCase().includes(normalizedSearch),
  );

  const totalRecapPages = Math.max(
    1,
    Math.ceil(filteredRecapRows.length / RECAP_PAGE_SIZE),
  );
  const safeRecapPage = Math.min(recapPage, totalRecapPages);
  const visibleRecapRows = filteredRecapRows.slice(
    (safeRecapPage - 1) * RECAP_PAGE_SIZE,
    safeRecapPage * RECAP_PAGE_SIZE,
  );

  const totalSessionsPages = Math.max(
    1,
    Math.ceil(attendance.sessions.length / SESSIONS_PAGE_SIZE),
  );
  const safeSessionsPage = Math.min(sessionsPage, totalSessionsPages);
  const visibleSessions = attendance.sessions.slice(
    (safeSessionsPage - 1) * SESSIONS_PAGE_SIZE,
    safeSessionsPage * SESSIONS_PAGE_SIZE,
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterPills
          contained
          options={modeOptions}
          value={viewMode}
          onChange={setViewMode}
        />

        {viewMode === "recap" ? (
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <Select
              compact
              fullWidth={false}
              aria-label={copy.monthLabel}
              value={attendance.month}
              disabled={isLoadingMonth}
              onChange={(event) => void handleMonthChange(event.target.value)}
              className="min-w-0 flex-1 sm:w-44 sm:flex-none"
            >
              {attendance.availableMonths.map((monthKey) => (
                <option key={monthKey} value={monthKey}>
                  {formatMonthLabel(monthKey, locale)}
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
        ) : null}
      </div>

      {viewMode === "roll_call" ? (
        <div className="space-y-4">
          <Card className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-wrap items-end gap-3">
                <FormField id="attendance-date" label={copy.dateLabel}>
                  <Input
                    id="attendance-date"
                    type="date"
                    compact
                    value={selectedDate}
                    onChange={(event) => loadDateDraft(event.target.value)}
                    className="w-44"
                  />
                </FormField>

                {isDateAlreadyRecorded ? (
                  <Badge tone="green">{copy.recordedBadge}</Badge>
                ) : null}
              </div>

              <Button
                size="sm"
                variant="secondary"
                disabled={isPending}
                onClick={handleResetAllPresent}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{copy.resetAllPresent}</span>
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <InsetPanel className="space-y-0.5 p-3">
                <Muted size="sm">{copy.statusPresent}</Muted>
                <CardTitle size="lg">{presentTotal}</CardTitle>
              </InsetPanel>

              <InsetPanel className="space-y-0.5 p-3">
                <Muted size="sm">{copy.statusSick}</Muted>
                <CardTitle size="lg">{sickTotal}</CardTitle>
              </InsetPanel>

              <InsetPanel className="space-y-0.5 p-3">
                <Muted size="sm">{copy.statusExcused}</Muted>
                <CardTitle size="lg">{excusedTotal}</CardTitle>
              </InsetPanel>

              <InsetPanel className="space-y-0.5 p-3">
                <Muted size="sm">{copy.statusAbsent}</Muted>
                <CardTitle size="lg">{absentTotal}</CardTitle>
              </InsetPanel>
            </div>

            <FormField id="attendance-topic-note" label={copy.topicNoteLabel}>
              <Input
                id="attendance-topic-note"
                compact
                maxLength={240}
                value={topicNote}
                onChange={(event) => {
                  setTopicNote(event.target.value);
                  setStatusMessage(null);
                }}
                placeholder={copy.topicNotePlaceholder}
              />
            </FormField>
          </Card>

          <Card padded={false} className="overflow-hidden">
            <div className="divide-y divide-border-default">
              {roster.map((student) => {
                const draft = draftsByStudent[student.studentId] ?? {
                  status: "present",
                  note: "",
                };

                return (
                  <div
                    key={student.studentId}
                    className="space-y-2.5 px-4 py-3.5 sm:px-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <CardTitle size="sm" className="truncate">
                          {student.fullName}
                        </CardTitle>
                        <Mono>{student.username}</Mono>
                      </div>

                      <StatusPills
                        options={statusOptions}
                        value={draft.status}
                        disabled={isPending}
                        onChange={(nextStatus) =>
                          updateStudentStatus(student.studentId, nextStatus)
                        }
                      />
                    </div>

                    {draft.status !== "present" ? (
                      <Input
                        compact
                        maxLength={160}
                        value={draft.note}
                        disabled={isPending}
                        onChange={(event) =>
                          updateStudentNote(
                            student.studentId,
                            event.target.value,
                          )
                        }
                        placeholder={copy.studentNotePlaceholder}
                      />
                    ) : null}
                  </div>
                );
              })}
            </div>

            <Divider />

            <div className="flex flex-wrap items-center justify-between gap-3 bg-subtle px-4 py-3 sm:px-5">
              <div className="min-w-0 flex-1">
                {errorMessage ? (
                  <FormMessage tone="error">{errorMessage}</FormMessage>
                ) : statusMessage ? (
                  <FormMessage tone="success">{statusMessage}</FormMessage>
                ) : (
                  <Muted size="sm">
                    {roster.length} {dictionary.common.students} ·{" "}
                    {formatIsoDateLabel(selectedDate, locale)}
                  </Muted>
                )}
              </div>

              <Button
                variant="accent"
                disabled={isPending}
                onClick={handleSaveAttendance}
              >
                <Check className="h-4 w-4" />
                <span>
                  {isPending ? dictionary.common.loading : copy.saveAction}
                </span>
              </Button>
            </div>
          </Card>
        </div>
      ) : (
        <div className="space-y-4">
          {attendance.sessions.length === 0 ? (
            <EmptyState
              title={copy.noSessionsTitle}
              description={copy.noSessionsDescription}
            />
          ) : (
            <>
              <Card padded={false} className="overflow-hidden">
                <TableToolbar>
                  <div className="flex items-center gap-2">
                    <SectionTitle size="sm">
                      {formatMonthLabel(attendance.month, locale)}
                    </SectionTitle>
                    <Badge tone="neutral" mono>
                      {attendance.sessions.length} {copy.sessionsRecordedLabel}
                    </Badge>
                  </div>

                  <Input
                    type="search"
                    compact
                    value={recapSearch}
                    onChange={(event) => {
                      setRecapSearch(event.target.value);
                      setRecapPage(1);
                    }}
                    placeholder={teacherCopy.searchStudentPlaceholder}
                    className="w-full sm:w-64"
                  />
                </TableToolbar>

                <div className="hidden sm:block">
                  <DataTable>
                    <TableHead subtle>
                      <TableHeaderCell>
                        {teacherCopy.studentColumn}
                      </TableHeaderCell>
                      <TableHeaderCell align="center">
                        {copy.codePresent}
                      </TableHeaderCell>
                      <TableHeaderCell align="center">
                        {copy.codeSick}
                      </TableHeaderCell>
                      <TableHeaderCell align="center">
                        {copy.codeExcused}
                      </TableHeaderCell>
                      <TableHeaderCell align="center">
                        {copy.codeAbsent}
                      </TableHeaderCell>
                      <TableHeaderCell align="right">
                        {copy.attendanceRateColumn}
                      </TableHeaderCell>
                    </TableHead>

                    <TableBody>
                      {visibleRecapRows.length === 0 ? (
                        <TableEmptyRow
                          colSpan={6}
                          message={teacherCopy.noMatchingStudents}
                        />
                      ) : (
                        visibleRecapRows.map((rowItem) => (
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
                                    rowItem.attendanceRate >= 80
                                      ? "green"
                                      : "orange"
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
                  {visibleRecapRows.length === 0 ? (
                    <div className="px-4 py-8 text-center">
                      <Muted>{teacherCopy.noMatchingStudents}</Muted>
                    </div>
                  ) : (
                    visibleRecapRows.map((rowItem) => (
                      <div
                        key={rowItem.studentId}
                        className="flex items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <Body className="truncate font-medium">
                            {rowItem.studentName}
                          </Body>

                          <div className="flex flex-wrap items-center gap-2">
                            <Mono>
                              {copy.codePresent}:{rowItem.presentCount} ·{" "}
                              {copy.codeSick}:{rowItem.sickCount} ·{" "}
                              {copy.codeExcused}:{rowItem.excusedCount} ·{" "}
                              {copy.codeAbsent}:{rowItem.absentCount}
                            </Mono>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          {rowItem.absentCount >= ALPA_ALERT_THRESHOLD ? (
                            <Badge tone="danger" mono>
                              {rowItem.absentCount} {copy.alpaAlertBadge}
                            </Badge>
                          ) : null}

                          {rowItem.attendanceRate !== null ? (
                            <Badge
                              tone={
                                rowItem.attendanceRate >= 80
                                  ? "green"
                                  : "orange"
                              }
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
                  currentPage={safeRecapPage}
                  totalItems={filteredRecapRows.length}
                  pageSize={RECAP_PAGE_SIZE}
                  previousLabel={dictionary.common.previous}
                  nextLabel={dictionary.common.next}
                  onPageChange={setRecapPage}
                />
              </Card>

              <Card padded={false} className="overflow-hidden">
                <div className="space-y-3 p-4 sm:p-5">
                  <SectionTitle size="sm">
                    {copy.recentSessionsTitle}
                  </SectionTitle>

                  <div className="space-y-2">
                    {visibleSessions.map((sessionItem) => (
                      <InsetPanel
                        key={sessionItem.sessionId}
                        className="flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <CardTitle size="xs">
                              {formatIsoDateLabel(
                                sessionItem.sessionDate,
                                locale,
                              )}
                            </CardTitle>

                            <Mono>
                              {copy.codePresent}:{sessionItem.presentCount} ·{" "}
                              {copy.codeSick}:{sessionItem.sickCount} ·{" "}
                              {copy.codeExcused}:{sessionItem.excusedCount} ·{" "}
                              {copy.codeAbsent}:{sessionItem.absentCount}
                            </Mono>
                          </div>

                          {sessionItem.topicNote ? (
                            <Muted size="sm">{sessionItem.topicNote}</Muted>
                          ) : null}
                        </div>

                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            loadDateDraft(sessionItem.sessionDate);
                            setViewMode("roll_call");
                          }}
                        >
                          {copy.editSessionAction}
                        </Button>
                      </InsetPanel>
                    ))}
                  </div>
                </div>

                <TablePagination
                  currentPage={safeSessionsPage}
                  totalItems={attendance.sessions.length}
                  pageSize={SESSIONS_PAGE_SIZE}
                  previousLabel={dictionary.common.previous}
                  nextLabel={dictionary.common.next}
                  onPageChange={setSessionsPage}
                />
              </Card>
            </>
          )}
        </div>
      )}
    </div>
  );
}
