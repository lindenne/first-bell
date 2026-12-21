"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  BackLink,
  Badge,
  Body,
  Button,
  Card,
  DataTable,
  FormField,
  FormMessage,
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
} from "@/components/foundations";
import {
  enrollStudentAction,
  removeClassSubjectAction,
  removeStudentFromClassAction,
  updateClassHomeroomAction,
  upsertClassSubjectAction,
} from "@/features/admin/actions";
import type { AdminClassDetail } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";

interface AdminClassDetailViewProps {
  detail: AdminClassDetail;
}

const ROSTER_PAGE_SIZE = 12;

export function AdminClassDetailView({ detail }: AdminClassDetailViewProps) {
  const router = useRouter();
  const { dictionary } = useLocale();
  const copy = dictionary.admin;

  const [homeroomTeacherId, setHomeroomTeacherId] = useState(
    detail.homeroomTeacherId ?? "",
  );
  const [selectedSubjectId, setSelectedSubjectId] = useState(
    detail.allSubjects[0]?.id ?? "",
  );
  const [selectedTeacherId, setSelectedTeacherId] = useState(
    detail.allTeachers[0]?.id ?? "",
  );
  const [selectedStudentId, setSelectedStudentId] = useState(
    detail.availableStudents[0]?.id ?? "",
  );
  const [rosterPage, setRosterPage] = useState(1);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const totalRosterPages = Math.max(
    1,
    Math.ceil(detail.enrolledStudents.length / ROSTER_PAGE_SIZE),
  );
  const safeRosterPage = Math.min(rosterPage, totalRosterPages);
  const visibleStudents = detail.enrolledStudents.slice(
    (safeRosterPage - 1) * ROSTER_PAGE_SIZE,
    safeRosterPage * ROSTER_PAGE_SIZE,
  );

  function handleSaveHomeroom(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await updateClassHomeroomAction({
        classId: detail.id,
        homeroomTeacherId: homeroomTeacherId || null,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to update homeroom teacher.");

        return;
      }

      router.refresh();
    });
  }

  function handleAssignSubject(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await upsertClassSubjectAction({
        classId: detail.id,
        subjectId: selectedSubjectId,
        teacherId: selectedTeacherId,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to assign teacher to subject.");

        return;
      }

      router.refresh();
    });
  }

  function handleRemoveSubject(classSubjectId: string) {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await removeClassSubjectAction({
        classSubjectId,
        classId: detail.id,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to remove subject mapping.");

        return;
      }

      router.refresh();
    });
  }

  function handleEnrollStudent(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedStudentId) {
      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      const result = await enrollStudentAction({
        classId: detail.id,
        studentId: selectedStudentId,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to enroll student.");

        return;
      }

      router.refresh();
    });
  }

  function handleRemoveStudent(studentId: string) {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await removeStudentFromClassAction({
        classId: detail.id,
        studentId,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to remove student.");

        return;
      }

      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3 border-b border-border-default pb-5">
        <BackLink href="/admin/classes">{copy.backToClasses}</BackLink>

        <header className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <Mono>{detail.academicYearName}</Mono>
            <PageTitle>
              {copy.classColumn} {detail.name}
            </PageTitle>
            <Muted>
              {copy.gradePrefix} {detail.gradeLevel} ·{" "}
              {detail.enrolledStudents.length} {dictionary.common.students}
            </Muted>
          </div>

          <Badge tone="blue">
            {detail.mappedSubjects.length} / {detail.allSubjects.length}{" "}
            {copy.subjects}
          </Badge>
        </header>
      </div>

      {errorMessage ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}

      <Card className="space-y-4">
        <SectionTitle>{copy.homeroomSectionTitle}</SectionTitle>

        <form
          onSubmit={handleSaveHomeroom}
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <FormField id="homeroom-select" label={copy.homeroomColumn}>
              <Select
                id="homeroom-select"
                value={homeroomTeacherId}
                onChange={(event) => setHomeroomTeacherId(event.target.value)}
              >
                <option value="">{copy.unassigned}</option>
                {detail.allTeachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.fullName} ({teacher.username})
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <Button type="submit" variant="accent" disabled={isPending}>
            {dictionary.common.save}
          </Button>
        </form>
      </Card>

      <Card className="space-y-5">
        <SectionTitle>{copy.subjectMappingTitle}</SectionTitle>

        <form
          onSubmit={handleAssignSubject}
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <FormField id="map-subject-select" label={copy.subjects}>
              <Select
                id="map-subject-select"
                value={selectedSubjectId}
                onChange={(event) => setSelectedSubjectId(event.target.value)}
              >
                {detail.allSubjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.code} — {subject.name}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <div className="flex-1">
            <FormField id="map-teacher-select" label={dictionary.roles.teacher}>
              <Select
                id="map-teacher-select"
                value={selectedTeacherId}
                onChange={(event) => setSelectedTeacherId(event.target.value)}
              >
                {detail.allTeachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.fullName}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <Button
            type="submit"
            variant="accent"
            disabled={isPending}
            className="w-full shrink-0 whitespace-nowrap sm:w-auto"
          >
            {copy.assignSubjectAction}
          </Button>
        </form>

        <Card padded={false} className="overflow-hidden">
          <DataTable>
            <TableHead subtle>
              <TableHeaderCell>{copy.codeColumn}</TableHeaderCell>
              <TableHeaderCell>{copy.subjects}</TableHeaderCell>
              <TableHeaderCell>{dictionary.roles.teacher}</TableHeaderCell>
              <TableHeaderCell align="right">
                {copy.actionColumn}
              </TableHeaderCell>
            </TableHead>

            <TableBody>
              {detail.mappedSubjects.length === 0 ? (
                <TableEmptyRow
                  colSpan={4}
                  message={dictionary.common.noData}
                />
              ) : (
                detail.mappedSubjects.map((pair) => (
                  <TableRow key={pair.id}>
                    <TableCell>
                      <Mono emphasis>{pair.subjectCode}</Mono>
                    </TableCell>

                    <TableCell>
                      <Body>{pair.subjectName}</Body>
                    </TableCell>

                    <TableCell>
                      <Body>{pair.teacherName}</Body>
                    </TableCell>

                    <TableCell align="right">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={isPending}
                        onClick={() => handleRemoveSubject(pair.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{copy.removeAction}</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </DataTable>
        </Card>
      </Card>

      <Card className="space-y-5">
        <SectionTitle>{copy.enrollStudentTitle}</SectionTitle>

        {detail.availableStudents.length > 0 ? (
          <form
            onSubmit={handleEnrollStudent}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <FormField
                id="enroll-student-select"
                label={dictionary.roles.student}
              >
                <Select
                  id="enroll-student-select"
                  value={selectedStudentId}
                  onChange={(event) => setSelectedStudentId(event.target.value)}
                >
                  {detail.availableStudents.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.fullName} (NIS {student.username})
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            <Button type="submit" variant="accent" disabled={isPending}>
              {copy.enrollStudentAction}
            </Button>
          </form>
        ) : null}

        <Card padded={false} className="overflow-hidden">
          <DataTable>
            <TableHead subtle>
              <TableHeaderCell>NIS</TableHeaderCell>
              <TableHeaderCell>{copy.nameColumn}</TableHeaderCell>
              <TableHeaderCell align="right">
                {copy.actionColumn}
              </TableHeaderCell>
            </TableHead>

            <TableBody>
              {visibleStudents.length === 0 ? (
                <TableEmptyRow
                  colSpan={3}
                  message={dictionary.common.noData}
                />
              ) : (
                visibleStudents.map((student) => (
                  <TableRow key={student.id}>
                    <TableCell>
                      <Mono>{student.username}</Mono>
                    </TableCell>

                    <TableCell>
                      <Body>{student.fullName}</Body>
                    </TableCell>

                    <TableCell align="right">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={isPending}
                        onClick={() => handleRemoveStudent(student.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{copy.removeAction}</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </DataTable>

          <TablePagination
            currentPage={safeRosterPage}
            totalItems={detail.enrolledStudents.length}
            pageSize={ROSTER_PAGE_SIZE}
            previousLabel={dictionary.common.previous}
            nextLabel={dictionary.common.next}
            onPageChange={setRosterPage}
          />
        </Card>
      </Card>
    </div>
  );
}
