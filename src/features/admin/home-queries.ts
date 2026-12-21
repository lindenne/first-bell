import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  academicYears,
  attendanceSessions,
  classes,
  users,
} from "@/db/schema";
import { getDatabaseCurrentDate } from "@/features/attendance/queries";
import { getAdminScheduleData } from "@/features/schedule/queries";
import {
  getDoubleBookedTeachers,
  getGuideSteps,
  getSetupChecks,
} from "./setup-checks";
import type { AdminHomeData } from "./types";

export async function getAdminHome(): Promise<AdminHomeData> {
  const [activeYear, scheduleData, activeUsers, subjectList, { todayDate }] =
    await Promise.all([
      db.query.academicYears.findFirst({
        where: eq(academicYears.isActive, true),
      }),
      getAdminScheduleData(),
      db.query.users.findMany({
        where: eq(users.isActive, true),
        columns: { id: true, fullName: true, role: true, isCounselor: true },
      }),
      db.query.subjects.findMany({ columns: { id: true } }),
      getDatabaseCurrentDate(),
    ]);

  const today = new Date(`${todayDate}T00:00:00Z`).getUTCDay();
  const todaySlots = scheduleData.slots.filter(
    (slot) => slot.dayOfWeek === today,
  );
  const todayClassSubjectIds = todaySlots.map((slot) => slot.classSubjectId);

  const [classList, todaySessions] = await Promise.all([
    activeYear
      ? db.query.classes.findMany({
          where: eq(classes.academicYearId, activeYear.id),
          with: {
            students: { columns: { studentId: true } },
            classSubjects: {
              with: { subject: true, teacher: { columns: { isActive: true } } },
            },
          },
        })
      : [],
    todayClassSubjectIds.length > 0
      ? db.query.attendanceSessions.findMany({
          where: and(
            eq(attendanceSessions.sessionDate, todayDate),
            inArray(attendanceSessions.classSubjectId, todayClassSubjectIds),
          ),
          columns: { classSubjectId: true },
        })
      : [],
  ]);

  const recordedIds = new Set(
    todaySessions.map((session) => session.classSubjectId),
  );
  const scheduledIds = new Set(
    scheduleData.slots.map((slot) => slot.classSubjectId),
  );
  const enrolledIds = new Set(
    classList.flatMap((schoolClass) =>
      schoolClass.students.map((enrollment) => enrollment.studentId),
    ),
  );

  const activeStudents = activeUsers.filter((user) => user.role === "student");
  const activeTeachers = activeUsers.filter((user) => user.role === "teacher");

  return {
    academicYearName: activeYear?.name ?? null,
    todayLessons: todaySlots.map((slot) => ({
      ...slot,
      hasAttendance: recordedIds.has(slot.classSubjectId),
    })),
    checks: getSetupChecks({
      hasActiveYear: Boolean(activeYear),
      hasCounselor: activeTeachers.some((teacher) => teacher.isCounselor),
      doubleBookedTeachers: getDoubleBookedTeachers(scheduleData.slots),
      studentsWithoutClass: activeStudents
        .filter((student) => !enrolledIds.has(student.id))
        .map((student) => student.fullName),
      classes: classList
        .sort((firstClass, secondClass) =>
          firstClass.name.localeCompare(secondClass.name),
        )
        .map((schoolClass) => ({
          name: schoolClass.name,
          hasHomeroomTeacher: schoolClass.homeroomTeacherId !== null,
          studentCount: schoolClass.students.length,
          lessons: schoolClass.classSubjects.map((classSubject) => ({
            subjectName: classSubject.subject.name,
            hasActiveTeacher: classSubject.teacher.isActive,
            isScheduled: scheduledIds.has(classSubject.id),
          })),
        })),
    }),
    guideSteps: getGuideSteps({
      hasActiveYear: Boolean(activeYear),
      subjects: subjectList.length,
      classes: classList.length,
      teachers: activeTeachers.length,
      students: enrolledIds.size,
      lessons: classList.flatMap((schoolClass) => schoolClass.classSubjects)
        .length,
      timetableSlots: scheduleData.slots.length,
    }),
    totals: {
      classes: classList.length,
      students: activeStudents.length,
      teachers: activeTeachers.length,
      subjects: subjectList.length,
    },
  };
}
