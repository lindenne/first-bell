import { and, desc, eq, inArray, like, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  academicYears,
  attendanceRecords,
  attendanceSessions,
  classes,
  classStudents,
  classSubjects,
} from "@/db/schema";
import { isValidUuid } from "@/lib/access";
import { attendanceMonthSchema } from "@/lib/validators";
import type {
  AdminAttendanceClassSummary,
  AdminAttendanceOverview,
  AdminAttendanceSessionLog,
  AdminAttendanceStudentRow,
  AttendanceSessionSummary,
  AttendanceStatus,
  StudentAttendanceHistoryItem,
  StudentAttendanceRecapRow,
  StudentPersonalAttendanceSummary,
  TeacherClassAttendancePayload,
} from "./types";

const ALPA_ALERT_THRESHOLD = 3;

export async function getDatabaseCurrentDate(): Promise<{
  todayDate: string;
  currentMonth: string;
}> {
  const result = await db.execute<{ today_date: string; month_key: string }>(
    sql`SELECT TO_CHAR(CURRENT_DATE, 'YYYY-MM-DD') AS today_date, TO_CHAR(CURRENT_DATE, 'YYYY-MM') AS month_key`,
  );

  return {
    todayDate: result.rows[0]?.today_date ?? "2026-12-06",
    currentMonth: result.rows[0]?.month_key ?? "2026-12",
  };
}

export async function getDatabaseCurrentMonth(): Promise<string> {
  const { currentMonth } = await getDatabaseCurrentDate();

  return currentMonth;
}

function resolveRequestedMonth(
  requestedMonth: string | undefined,
  fallbackMonth: string,
): string {
  if (!requestedMonth) {
    return fallbackMonth;
  }

  const parsed = attendanceMonthSchema.safeParse(requestedMonth);

  return parsed.success ? parsed.data : fallbackMonth;
}

function calculateAttendanceRate(
  presentCount: number,
  totalSessions: number,
): number | null {
  if (totalSessions === 0) {
    return null;
  }

  return Math.round((presentCount / totalSessions) * 100);
}

export async function getTeacherClassAttendance(
  teacherId: string,
  classSubjectId: string,
  requestedMonth?: string,
): Promise<TeacherClassAttendancePayload | null> {
  if (!isValidUuid(classSubjectId)) {
    return null;
  }

  const classSubject = await db.query.classSubjects.findFirst({
    where: and(
      eq(classSubjects.id, classSubjectId),
      eq(classSubjects.teacherId, teacherId),
    ),
    with: {
      schoolClass: true,
      subject: true,
    },
  });

  if (!classSubject) {
    return null;
  }

  const [dateInfo, enrollments, allSessions] = await Promise.all([
    getDatabaseCurrentDate(),
    db.query.classStudents.findMany({
      where: eq(classStudents.classId, classSubject.classId),
      with: { student: true },
    }),
    db.query.attendanceSessions.findMany({
      where: eq(attendanceSessions.classSubjectId, classSubject.id),
      orderBy: [desc(attendanceSessions.sessionDate)],
      with: { records: true },
    }),
  ]);
  const { todayDate, currentMonth } = dateInfo;

  const activeStudents = enrollments
    .map((enrollment) => enrollment.student)
    .filter((student) => student.isActive)
    .sort((firstStudent, secondStudent) =>
      firstStudent.fullName.localeCompare(secondStudent.fullName),
    );

  const monthSet = new Set<string>([currentMonth]);
  for (const sessionItem of allSessions) {
    monthSet.add(sessionItem.sessionDate.slice(0, 7));
  }

  const selectedMonth = resolveRequestedMonth(requestedMonth, currentMonth);
  monthSet.add(selectedMonth);

  const availableMonths = Array.from(monthSet).sort((firstMonth, secondMonth) =>
    secondMonth.localeCompare(firstMonth),
  );

  const recordsByDate: TeacherClassAttendancePayload["recordsByDate"] = {};
  for (const sessionItem of allSessions) {
    const statuses: Record<
      string,
      { status: AttendanceStatus; note: string }
    > = {};

    for (const record of sessionItem.records) {
      statuses[record.studentId] = {
        status: record.status,
        note: record.note ?? "",
      };
    }

    recordsByDate[sessionItem.sessionDate] = {
      topicNote: sessionItem.topicNote ?? "",
      statuses,
    };
  }

  const monthlySessions = allSessions.filter((sessionItem) =>
    sessionItem.sessionDate.startsWith(selectedMonth),
  );

  const sessionSummaries: AttendanceSessionSummary[] = monthlySessions.map(
    (sessionItem) => {
      let presentCount = 0;
      let sickCount = 0;
      let excusedCount = 0;
      let absentCount = 0;

      for (const record of sessionItem.records) {
        if (record.status === "present") {
          presentCount += 1;
        } else if (record.status === "sick") {
          sickCount += 1;
        } else if (record.status === "excused") {
          excusedCount += 1;
        } else if (record.status === "absent") {
          absentCount += 1;
        }
      }

      return {
        sessionId: sessionItem.id,
        sessionDate: sessionItem.sessionDate,
        topicNote: sessionItem.topicNote,
        presentCount,
        sickCount,
        excusedCount,
        absentCount,
      };
    },
  );

  const countsByStudent = new Map<
    string,
    { present: number; sick: number; excused: number; absent: number }
  >();

  for (const student of activeStudents) {
    countsByStudent.set(student.id, {
      present: 0,
      sick: 0,
      excused: 0,
      absent: 0,
    });
  }

  for (const sessionItem of monthlySessions) {
    for (const record of sessionItem.records) {
      const bucket = countsByStudent.get(record.studentId);
      if (!bucket) {
        continue;
      }

      bucket[record.status] += 1;
    }
  }

  const recapRows: StudentAttendanceRecapRow[] = activeStudents.map(
    (student) => {
      const bucket = countsByStudent.get(student.id) ?? {
        present: 0,
        sick: 0,
        excused: 0,
        absent: 0,
      };
      const totalSessions =
        bucket.present + bucket.sick + bucket.excused + bucket.absent;

      return {
        studentId: student.id,
        studentName: student.fullName,
        studentUsername: student.username,
        presentCount: bucket.present,
        sickCount: bucket.sick,
        excusedCount: bucket.excused,
        absentCount: bucket.absent,
        totalSessions,
        attendanceRate: calculateAttendanceRate(bucket.present, totalSessions),
      };
    },
  );

  return {
    classSubjectId: classSubject.id,
    className: classSubject.schoolClass.name,
    subjectCode: classSubject.subject.code,
    todayDate,
    month: selectedMonth,
    availableMonths,
    sessions: sessionSummaries,
    recapRows,
    recordsByDate,
  };
}

export async function getStudentPersonalAttendance(
  studentId: string,
  requestedMonth?: string,
): Promise<StudentPersonalAttendanceSummary> {
  const [currentMonth, recordRows] = await Promise.all([
    getDatabaseCurrentMonth(),
    db.query.attendanceRecords.findMany({
      where: eq(attendanceRecords.studentId, studentId),
      with: {
        session: {
          with: {
            classSubject: {
              with: {
                subject: true,
              },
            },
          },
        },
      },
    }),
  ]);

  const selectedMonth = resolveRequestedMonth(requestedMonth, currentMonth);

  const sortedRecords = [...recordRows].sort((firstRow, secondRow) =>
    secondRow.session.sessionDate.localeCompare(firstRow.session.sessionDate),
  );

  let presentCount = 0;
  let sickCount = 0;
  let excusedCount = 0;
  let absentCount = 0;

  for (const record of sortedRecords) {
    if (!record.session.sessionDate.startsWith(selectedMonth)) {
      continue;
    }

    if (record.status === "present") {
      presentCount += 1;
    } else if (record.status === "sick") {
      sickCount += 1;
    } else if (record.status === "excused") {
      excusedCount += 1;
    } else if (record.status === "absent") {
      absentCount += 1;
    }
  }

  const totalSessions = presentCount + sickCount + excusedCount + absentCount;

  const recentHistory: StudentAttendanceHistoryItem[] = sortedRecords
    .slice(0, 25)
    .map((record) => ({
      recordId: record.id,
      sessionDate: record.session.sessionDate,
      subjectName: record.session.classSubject.subject.name,
      subjectCode: record.session.classSubject.subject.code,
      status: record.status,
      note: record.note,
      topicNote: record.session.topicNote,
    }));

  return {
    month: selectedMonth,
    presentCount,
    sickCount,
    excusedCount,
    absentCount,
    totalSessions,
    attendanceRate: calculateAttendanceRate(presentCount, totalSessions),
    recentHistory,
  };
}

export async function getAdminAttendanceOverview(
  requestedMonth?: string,
): Promise<AdminAttendanceOverview> {
  const [currentMonth, activeYear] = await Promise.all([
    getDatabaseCurrentMonth(),
    db.query.academicYears.findFirst({
      where: eq(academicYears.isActive, true),
    }),
  ]);

  const selectedMonth = resolveRequestedMonth(requestedMonth, currentMonth);

  if (!activeYear) {
    return {
      month: selectedMonth,
      availableMonths: [selectedMonth],
      classSummaries: [],
      studentRows: [],
      recentSessions: [],
    };
  }

  const activeClasses = await db.query.classes.findMany({
    where: eq(classes.academicYearId, activeYear.id),
    with: {
      homeroomTeacher: true,
      students: {
        with: { student: true },
      },
      classSubjects: true,
    },
  });

  const sortedClasses = [...activeClasses].sort((firstClass, secondClass) => {
    if (firstClass.gradeLevel !== secondClass.gradeLevel) {
      return firstClass.gradeLevel - secondClass.gradeLevel;
    }

    return firstClass.name.localeCompare(secondClass.name);
  });

  const classSubjectIds = sortedClasses.flatMap((schoolClass) =>
    schoolClass.classSubjects.map((pair) => pair.id),
  );

  const [allSessionDates, monthSessions] = await Promise.all([
    classSubjectIds.length > 0
      ? db
          .select({ sessionDate: attendanceSessions.sessionDate })
          .from(attendanceSessions)
          .where(inArray(attendanceSessions.classSubjectId, classSubjectIds))
      : Promise.resolve([]),
    classSubjectIds.length > 0
      ? db.query.attendanceSessions.findMany({
          where: and(
            inArray(attendanceSessions.classSubjectId, classSubjectIds),
            like(attendanceSessions.sessionDate, `${selectedMonth}%`),
          ),
          orderBy: [desc(attendanceSessions.sessionDate)],
          with: {
            recorder: true,
            records: true,
            classSubject: {
              with: {
                schoolClass: true,
                subject: true,
              },
            },
          },
        })
      : Promise.resolve([]),
  ]);

  const monthSet = new Set<string>([currentMonth, selectedMonth]);
  for (const row of allSessionDates) {
    monthSet.add(row.sessionDate.slice(0, 7));
  }

  const availableMonths = Array.from(monthSet).sort((firstMonth, secondMonth) =>
    secondMonth.localeCompare(firstMonth),
  );

  const studentCounts = new Map<
    string,
    { present: number; sick: number; excused: number; absent: number }
  >();
  const classSessionCounts = new Map<string, number>();

  for (const sessionItem of monthSessions) {
    const classId = sessionItem.classSubject.classId;
    classSessionCounts.set(classId, (classSessionCounts.get(classId) ?? 0) + 1);

    for (const record of sessionItem.records) {
      const bucket = studentCounts.get(record.studentId) ?? {
        present: 0,
        sick: 0,
        excused: 0,
        absent: 0,
      };
      bucket[record.status] += 1;
      studentCounts.set(record.studentId, bucket);
    }
  }

  const studentRows: AdminAttendanceStudentRow[] = [];
  const classSummaries: AdminAttendanceClassSummary[] = [];

  for (const schoolClass of sortedClasses) {
    let classPresent = 0;
    let classSick = 0;
    let classExcused = 0;
    let classAbsent = 0;
    let flaggedStudentCount = 0;

    const enrolledStudents = schoolClass.students
      .map((enrollment) => enrollment.student)
      .filter((student) => student.isActive)
      .sort((firstStudent, secondStudent) =>
        firstStudent.fullName.localeCompare(secondStudent.fullName),
      );

    for (const student of enrolledStudents) {
      const bucket = studentCounts.get(student.id) ?? {
        present: 0,
        sick: 0,
        excused: 0,
        absent: 0,
      };
      const totalSessions =
        bucket.present + bucket.sick + bucket.excused + bucket.absent;

      classPresent += bucket.present;
      classSick += bucket.sick;
      classExcused += bucket.excused;
      classAbsent += bucket.absent;

      if (bucket.absent >= ALPA_ALERT_THRESHOLD) {
        flaggedStudentCount += 1;
      }

      studentRows.push({
        studentId: student.id,
        studentName: student.fullName,
        studentUsername: student.username,
        classId: schoolClass.id,
        className: schoolClass.name,
        presentCount: bucket.present,
        sickCount: bucket.sick,
        excusedCount: bucket.excused,
        absentCount: bucket.absent,
        totalSessions,
        attendanceRate: calculateAttendanceRate(bucket.present, totalSessions),
      });
    }

    const classTotalRecords =
      classPresent + classSick + classExcused + classAbsent;

    classSummaries.push({
      classId: schoolClass.id,
      className: schoolClass.name,
      gradeLevel: schoolClass.gradeLevel,
      homeroomTeacherName: schoolClass.homeroomTeacher?.fullName ?? null,
      sessionCount: classSessionCounts.get(schoolClass.id) ?? 0,
      presentCount: classPresent,
      sickCount: classSick,
      excusedCount: classExcused,
      absentCount: classAbsent,
      attendanceRate: calculateAttendanceRate(classPresent, classTotalRecords),
      flaggedStudentCount,
    });
  }

  const recentSessions: AdminAttendanceSessionLog[] = monthSessions
    .slice(0, 200)
    .map((sessionItem) => {
      let presentCount = 0;
      let sickCount = 0;
      let excusedCount = 0;
      let absentCount = 0;

      for (const record of sessionItem.records) {
        if (record.status === "present") {
          presentCount += 1;
        } else if (record.status === "sick") {
          sickCount += 1;
        } else if (record.status === "excused") {
          excusedCount += 1;
        } else if (record.status === "absent") {
          absentCount += 1;
        }
      }

      return {
        sessionId: sessionItem.id,
        sessionDate: sessionItem.sessionDate,
        classId: sessionItem.classSubject.classId,
        className: sessionItem.classSubject.schoolClass.name,
        subjectCode: sessionItem.classSubject.subject.code,
        subjectName: sessionItem.classSubject.subject.name,
        teacherName: sessionItem.recorder.fullName,
        topicNote: sessionItem.topicNote,
        presentCount,
        sickCount,
        excusedCount,
        absentCount,
      };
    });

  return {
    month: selectedMonth,
    availableMonths,
    classSummaries,
    studentRows,
    recentSessions,
  };
}
