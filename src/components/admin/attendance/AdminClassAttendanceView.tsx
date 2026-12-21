"use client";

import {
  formatRate,
  StudentAttendanceTable,
} from "@/components/attendance/StudentAttendanceTable";
import {
  Button,
  Notice,
  PageHeader,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/foundations";
import { OFTEN_ABSENT_DAYS } from "@/features/attendance/attendance-summary";
import type { AdminClassAttendance } from "@/features/attendance/types";
import { downloadStudentAttendanceCsv } from "@/lib/attendance-csv-download";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { ClassSessionList } from "./ClassSessionList";
import { MonthSelect } from "./MonthSelect";

interface AdminClassAttendanceViewProps {
  attendance: AdminClassAttendance;
}

export function AdminClassAttendanceView({
  attendance,
}: AdminClassAttendanceViewProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.attendance;
  const { month, students, sessions, className } = attendance;

  // The names an admin came for are on top, the rest stays alphabetical.
  const sortedStudents = students.toSorted(
    (firstStudent, secondStudent) =>
      Number(secondStudent.absentDays >= OFTEN_ABSENT_DAYS) -
        Number(firstStudent.absentDays >= OFTEN_ABSENT_DAYS) ||
      firstStudent.studentName.localeCompare(secondStudent.studentName),
  );

  return (
    <div className="space-y-8">
      <PageHeader
        parentHref={`/admin/attendance?month=${month}`}
        parentLabel={dictionary.admin.attendance}
        title={fillCopy(dictionary.admin.classPage.title, { name: className })}
        meta={
          attendance.attendanceRate === null
            ? attendance.homeroomTeacherName
            : fillCopy(copy.classRate, {
                rate: formatRate(attendance.attendanceRate),
              })
        }
      >
        <MonthSelect
          month={month}
          availableMonths={attendance.availableMonths}
        />

        <Button
          variant="secondary"
          disabled={sessions.length === 0}
          onClick={() =>
            downloadStudentAttendanceCsv(students, className, month, dictionary)
          }
        >
          {dictionary.teacher.exportCsvAction}
        </Button>
      </PageHeader>

      {sessions.length === 0 ? (
        <Notice>{copy.noSessionsInMonth}</Notice>
      ) : (
        <Tabs defaultValue="students">
          <TabsList plain>
            <TabsTrigger plain value="students">
              {dictionary.admin.classPage.studentsTab} {students.length}
            </TabsTrigger>

            <TabsTrigger plain value="sessions">
              {copy.sessionsTab} {sessions.length}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="students" className="mt-8">
            <StudentAttendanceTable
              rows={sortedStudents}
              isOftenAbsent={(student) =>
                student.absentDays >= OFTEN_ABSENT_DAYS
              }
            />
          </TabsContent>

          <TabsContent value="sessions" className="mt-8">
            <ClassSessionList sessions={sessions} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
