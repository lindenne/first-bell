import {
  and,
  asc,
  count,
  countDistinct,
  desc,
  eq,
  inArray,
  like,
  ne,
  sql,
} from "drizzle-orm";
import { db } from "@/db";
import {
  academicYears,
  attendanceRecords,
  attendanceSessions,
  classes,
  classSubjects,
} from "@/db/schema";
import { isValidUuid } from "@/lib/access";
import {
  calculateAttendanceRate,
  groupStatusTotals,
  OFTEN_ABSENT_DAYS,
  sortByAttendance,
  type StudentAttendance,
} from "./attendance-summary";
import { getDatabaseCurrentMonth, resolveRequestedMonth } from "./queries";
import type {
  AdminAttendancePage,
  AdminAttendanceStudentRow,
  AdminClassAttendance,
} from "./types";

const NOTHING_RECORDED: StudentAttendance = {
  counts: { present: 0, sick: 0, excused: 0, absent: 0 },
  absentDays: 0,
};

function getActiveClasses() {
  return db.query.classes.findMany({
    where: inArray(
      classes.academicYearId,
      db
        .select({ id: academicYears.id })
        .from(academicYears)
        .where(eq(academicYears.isActive, true)),
    ),
    orderBy: [asc(classes.gradeLevel), asc(classes.name)],
    with: {
      homeroomTeacher: { columns: { fullName: true } },
      students: {
        with: {
          student: {
            columns: {
              id: true,
              fullName: true,
              username: true,
              isActive: true,
            },
          },
        },
      },
      classSubjects: { columns: { id: true } },
    },
  });
}

type ActiveClass = Awaited<ReturnType<typeof getActiveClasses>>[number];

function isInMonth(classSubjectIds: string[], month: string) {
  return and(
    inArray(attendanceSessions.classSubjectId, classSubjectIds),
    like(attendanceSessions.sessionDate, `${month}%`),
  );
}

/** Adds up in the database. A whole school records far too much to load. */
async function getStudentTotals(classSubjectIds: string[], month: string) {
  const totals = await db
    .select({
      studentId: attendanceRecords.studentId,
      status: attendanceRecords.status,
      lessonCount: count(),
      dayCount: countDistinct(attendanceSessions.sessionDate),
    })
    .from(attendanceRecords)
    .innerJoin(
      attendanceSessions,
      eq(attendanceSessions.id, attendanceRecords.sessionId),
    )
    .where(isInMonth(classSubjectIds, month))
    .groupBy(attendanceRecords.studentId, attendanceRecords.status);

  return groupStatusTotals(totals);
}

/** Counts the lessons of a class, whoever sits in it today. */
function getClassTotals(classSubjectIds: string[], month: string) {
  return db
    .select({
      classId: classSubjects.classId,
      sessionCount: countDistinct(attendanceSessions.id),
      recordCount: count(attendanceRecords.id),
      presentCount:
        sql<number>`count(*) filter (where ${attendanceRecords.status} = 'present')`.mapWith(
          Number,
        ),
    })
    .from(attendanceSessions)
    .innerJoin(
      classSubjects,
      eq(classSubjects.id, attendanceSessions.classSubjectId),
    )
    .leftJoin(
      attendanceRecords,
      eq(attendanceRecords.sessionId, attendanceSessions.id),
    )
    .where(isInMonth(classSubjectIds, month))
    .groupBy(classSubjects.classId);
}

async function loadMonth(requestedMonth?: string) {
  const [currentMonth, classList] = await Promise.all([
    getDatabaseCurrentMonth(),
    getActiveClasses(),
  ]);
  const month = resolveRequestedMonth(requestedMonth, currentMonth);
  const classSubjectIds = classList.flatMap((schoolClass) =>
    schoolClass.classSubjects.map((pair) => pair.id),
  );
  const [recordedMonths, studentTotals, classTotals] = await Promise.all([
    db
      .selectDistinct({
        month: sql<string>`left(${attendanceSessions.sessionDate}, 7)`,
      })
      .from(attendanceSessions)
      .where(inArray(attendanceSessions.classSubjectId, classSubjectIds)),
    getStudentTotals(classSubjectIds, month),
    getClassTotals(classSubjectIds, month),
  ]);
  const months = new Set([
    currentMonth,
    month,
    ...recordedMonths.map((row) => row.month),
  ]);

  return {
    month,
    availableMonths: Array.from(months).sort().reverse(),
    classList,
    studentTotals,
    classTotals: new Map(classTotals.map((row) => [row.classId, row])),
  };
}

function buildStudentRows(
  schoolClass: ActiveClass,
  studentTotals: Map<string, StudentAttendance>,
): AdminAttendanceStudentRow[] {
  return schoolClass.students
    .map((enrollment) => enrollment.student)
    .filter((student) => student.isActive)
    .map((student) => {
      const { counts, absentDays } =
        studentTotals.get(student.id) ?? NOTHING_RECORDED;
      const totalSessions =
        counts.present + counts.sick + counts.excused + counts.absent;

      return {
        studentId: student.id,
        studentName: student.fullName,
        studentUsername: student.username,
        classId: schoolClass.id,
        className: schoolClass.name,
        presentCount: counts.present,
        sickCount: counts.sick,
        excusedCount: counts.excused,
        absentCount: counts.absent,
        absentDays,
        totalSessions,
        attendanceRate: calculateAttendanceRate(counts.present, totalSessions),
      };
    })
    .sort((firstRow, secondRow) =>
      firstRow.studentName.localeCompare(secondRow.studentName),
    );
}

export async function getAdminAttendancePage(
  requestedMonth?: string,
): Promise<AdminAttendancePage> {
  const { month, availableMonths, classList, studentTotals, classTotals } =
    await loadMonth(requestedMonth);
  const students = classList.flatMap((schoolClass) =>
    buildStudentRows(schoolClass, studentTotals),
  );
  const recorded = Array.from(classTotals.values());
  const oftenAbsent = students.filter(
    (student) => student.absentDays >= OFTEN_ABSENT_DAYS,
  );

  return {
    month,
    availableMonths,
    attendanceRate: calculateAttendanceRate(
      recorded.reduce((total, row) => total + row.presentCount, 0),
      recorded.reduce((total, row) => total + row.recordCount, 0),
    ),
    oftenAbsent: oftenAbsent.sort(
      (firstStudent, secondStudent) =>
        secondStudent.absentDays - firstStudent.absentDays ||
        firstStudent.studentName.localeCompare(secondStudent.studentName),
    ),
    classes: sortByAttendance(
      classList.map((schoolClass) => {
        const totals = classTotals.get(schoolClass.id);

        return {
          classId: schoolClass.id,
          className: schoolClass.name,
          gradeLevel: schoolClass.gradeLevel,
          homeroomTeacherName: schoolClass.homeroomTeacher?.fullName ?? null,
          sessionCount: totals?.sessionCount ?? 0,
          attendanceRate: calculateAttendanceRate(
            totals?.presentCount ?? 0,
            totals?.recordCount ?? 0,
          ),
          oftenAbsentCount: oftenAbsent.filter(
            (student) => student.classId === schoolClass.id,
          ).length,
        };
      }),
    ),
  };
}

export async function getAdminClassAttendance(
  classId: string,
  requestedMonth?: string,
): Promise<AdminClassAttendance | null> {
  if (!isValidUuid(classId)) {
    return null;
  }

  const { month, availableMonths, classList, studentTotals, classTotals } =
    await loadMonth(requestedMonth);
  const schoolClass = classList.find((candidate) => candidate.id === classId);

  if (!schoolClass) {
    return null;
  }

  const sessions = await db.query.attendanceSessions.findMany({
    where: isInMonth(
      schoolClass.classSubjects.map((pair) => pair.id),
      month,
    ),
    orderBy: [
      desc(attendanceSessions.sessionDate),
      desc(attendanceSessions.createdAt),
    ],
    with: {
      recorder: { columns: { fullName: true } },
      records: {
        columns: { status: true, note: true },
        where: ne(attendanceRecords.status, "present"),
        with: { student: { columns: { fullName: true } } },
      },
      classSubject: {
        columns: { id: true },
        with: { subject: { columns: { name: true } } },
      },
    },
  });
  const totals = classTotals.get(classId);

  return {
    classId,
    className: schoolClass.name,
    homeroomTeacherName: schoolClass.homeroomTeacher?.fullName ?? null,
    month,
    availableMonths,
    attendanceRate: calculateAttendanceRate(
      totals?.presentCount ?? 0,
      totals?.recordCount ?? 0,
    ),
    students: buildStudentRows(schoolClass, studentTotals),
    sessions: sessions.map((session) => ({
      sessionId: session.id,
      sessionDate: session.sessionDate,
      subjectName: session.classSubject.subject.name,
      teacherName: session.recorder.fullName,
      topicNote: session.topicNote,
      exceptions: session.records
        .map(({ student, status, note }) => ({
          studentName: student.fullName,
          status,
          note,
        }))
        .sort((firstEntry, secondEntry) =>
          firstEntry.studentName.localeCompare(secondEntry.studentName),
        ),
    })),
  };
}

/** Every student of the school, for the spreadsheet download. */
export async function getAdminAttendanceStudents(
  requestedMonth?: string,
): Promise<AdminAttendanceStudentRow[]> {
  const { classList, studentTotals } = await loadMonth(requestedMonth);

  return classList.flatMap((schoolClass) =>
    buildStudentRows(schoolClass, studentTotals),
  );
}
