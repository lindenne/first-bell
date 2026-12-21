import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  academicYears,
  classes,
  classStudents,
  classSubjects,
  scheduleSlots,
} from "@/db/schema";
import type { ScheduleDayOfWeek } from "@/lib/schedule";
import type { AdminSchedulePageData, ScheduleSlotItem } from "./types";

function mapSlotRecord(record: {
  id: string;
  classSubjectId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room: string | null;
  classSubject: {
    classId: string;
    teacherId: string;
    schoolClass: { name: string };
    subject: { name: string; code: string };
    teacher: { fullName: string };
  };
}): ScheduleSlotItem {
  return {
    id: record.id,
    classSubjectId: record.classSubjectId,
    classId: record.classSubject.classId,
    className: record.classSubject.schoolClass.name,
    subjectName: record.classSubject.subject.name,
    subjectCode: record.classSubject.subject.code,
    teacherId: record.classSubject.teacherId,
    teacherName: record.classSubject.teacher.fullName,
    dayOfWeek: record.dayOfWeek as ScheduleDayOfWeek,
    startTime: record.startTime,
    endTime: record.endTime,
    room: record.room,
  };
}

export async function getAdminScheduleData(): Promise<AdminSchedulePageData> {
  const activeYear = await db.query.academicYears.findFirst({
    where: eq(academicYears.isActive, true),
  });

  if (!activeYear) {
    return {
      academicYearName: null,
      classes: [],
      slots: [],
    };
  }

  const classRecords = await db.query.classes.findMany({
    where: eq(classes.academicYearId, activeYear.id),
    orderBy: [asc(classes.gradeLevel), asc(classes.name)],
    with: {
      classSubjects: {
        with: {
          subject: true,
          teacher: true,
        },
      },
    },
  });

  const classSubjectIds = classRecords.flatMap((classRecord) =>
    classRecord.classSubjects.map((pair) => pair.id),
  );

  const slotRecords =
    classSubjectIds.length > 0
      ? await db.query.scheduleSlots.findMany({
          where: inArray(scheduleSlots.classSubjectId, classSubjectIds),
          orderBy: [asc(scheduleSlots.dayOfWeek), asc(scheduleSlots.startTime)],
          with: {
            classSubject: {
              with: {
                schoolClass: true,
                subject: true,
                teacher: true,
              },
            },
          },
        })
      : [];

  return {
    academicYearName: activeYear.name,
    classes: classRecords.map((classRecord) => ({
      id: classRecord.id,
      name: classRecord.name,
      gradeLevel: classRecord.gradeLevel,
      subjects: [...classRecord.classSubjects]
        .sort((firstPair, secondPair) =>
          firstPair.subject.name.localeCompare(secondPair.subject.name),
        )
        .map((pair) => ({
          classSubjectId: pair.id,
          subjectCode: pair.subject.code,
          subjectName: pair.subject.name,
          teacherId: pair.teacherId,
          teacherName: pair.teacher.fullName,
        })),
    })),
    slots: slotRecords.map(mapSlotRecord),
  };
}

export async function getStudentWeeklySchedule(
  studentId: string,
): Promise<ScheduleSlotItem[]> {
  const activeYear = await db.query.academicYears.findFirst({
    where: eq(academicYears.isActive, true),
  });

  const enrollments = await db.query.classStudents.findMany({
    where: eq(classStudents.studentId, studentId),
    with: {
      schoolClass: {
        with: {
          classSubjects: true,
        },
      },
    },
  });

  const activeEnrollment = activeYear
    ? enrollments.find(
        (enrollment) => enrollment.schoolClass.academicYearId === activeYear.id,
      )
    : enrollments[0];

  if (!activeEnrollment) {
    return [];
  }

  const pairIds = activeEnrollment.schoolClass.classSubjects.map(
    (pair) => pair.id,
  );
  if (pairIds.length === 0) {
    return [];
  }

  const slotRecords = await db.query.scheduleSlots.findMany({
    where: inArray(scheduleSlots.classSubjectId, pairIds),
    orderBy: [asc(scheduleSlots.dayOfWeek), asc(scheduleSlots.startTime)],
    with: {
      classSubject: {
        with: {
          schoolClass: true,
          subject: true,
          teacher: true,
        },
      },
    },
  });

  return slotRecords.map(mapSlotRecord);
}

export async function getTeacherWeeklySchedule(
  teacherId: string,
): Promise<ScheduleSlotItem[]> {
  const activeYear = await db.query.academicYears.findFirst({
    where: eq(academicYears.isActive, true),
  });

  const taughtPairs = await db.query.classSubjects.findMany({
    where: eq(classSubjects.teacherId, teacherId),
    with: {
      schoolClass: true,
    },
  });

  const activePairIds = taughtPairs
    .filter(
      (pair) => !activeYear || pair.schoolClass.academicYearId === activeYear.id,
    )
    .map((pair) => pair.id);

  if (activePairIds.length === 0) {
    return [];
  }

  const slotRecords = await db.query.scheduleSlots.findMany({
    where: inArray(scheduleSlots.classSubjectId, activePairIds),
    orderBy: [asc(scheduleSlots.dayOfWeek), asc(scheduleSlots.startTime)],
    with: {
      classSubject: {
        with: {
          schoolClass: true,
          subject: true,
          teacher: true,
        },
      },
    },
  });

  return slotRecords.map(mapSlotRecord);
}
