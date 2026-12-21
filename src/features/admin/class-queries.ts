import { and, asc, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import {
  academicYears,
  classes,
  scheduleSlots,
  subjects,
  users,
} from "@/db/schema";
import { isValidUuid } from "@/lib/access";
import { getUsedClassSubjectIds } from "./lesson-usage";
import type { AdminClassDetail, AdminClassesPage } from "./types";

export async function getAdminClassesPage(
  requestedYearId?: string,
): Promise<AdminClassesPage> {
  const [years, subjectList] = await Promise.all([
    db.query.academicYears.findMany({
      orderBy: [desc(academicYears.isActive), desc(academicYears.createdAt)],
      columns: { id: true, name: true, isActive: true },
    }),
    db.query.subjects.findMany({ columns: { id: true } }),
  ]);
  const selectedYear =
    years.find((year) => year.id === requestedYearId) ??
    years.find((year) => year.isActive) ??
    null;

  const classList = selectedYear
    ? await db.query.classes.findMany({
        where: eq(classes.academicYearId, selectedYear.id),
        orderBy: [asc(classes.gradeLevel), asc(classes.name)],
        with: {
          homeroomTeacher: { columns: { fullName: true } },
          students: { columns: { id: true } },
          classSubjects: { columns: { id: true } },
        },
      })
    : [];

  return {
    years,
    selectedYear,
    totalSubjects: subjectList.length,
    classes: classList.map((schoolClass) => ({
      id: schoolClass.id,
      name: schoolClass.name,
      gradeLevel: schoolClass.gradeLevel,
      homeroomTeacherName: schoolClass.homeroomTeacher?.fullName ?? null,
      studentCount: schoolClass.students.length,
      subjectCount: schoolClass.classSubjects.length,
    })),
  };
}

export async function getAdminClassDetail(
  classId: string,
): Promise<AdminClassDetail | null> {
  if (!isValidUuid(classId)) {
    return null;
  }

  const classRecord = await db.query.classes.findFirst({
    where: eq(classes.id, classId),
    with: {
      academicYear: true,
      classSubjects: true,
      students: { with: { student: true } },
    },
  });

  if (!classRecord) {
    return null;
  }

  const [siblingClasses, teacherList, studentList, subjectList, slots, usedIds] =
    await Promise.all([
      db.query.classes.findMany({
        where: and(
          eq(classes.academicYearId, classRecord.academicYearId),
          ne(classes.id, classId),
        ),
        orderBy: [asc(classes.name)],
        with: {
          students: { columns: { studentId: true } },
          classSubjects: { columns: { subjectId: true, teacherId: true } },
        },
      }),
      db.query.users.findMany({
        where: eq(users.role, "teacher"),
        orderBy: [asc(users.fullName)],
        columns: { id: true, fullName: true, isActive: true },
      }),
      db.query.users.findMany({
        where: and(eq(users.role, "student"), eq(users.isActive, true)),
        orderBy: [asc(users.fullName)],
        columns: { id: true, username: true, fullName: true },
      }),
      db.query.subjects.findMany({ orderBy: [asc(subjects.name)] }),
      db
        .selectDistinct({ classSubjectId: scheduleSlots.classSubjectId })
        .from(scheduleSlots),
      getUsedClassSubjectIds(classRecord.classSubjects.map((pair) => pair.id)),
    ]);

  const scheduledIds = new Set(slots.map((slot) => slot.classSubjectId));
  const pairBySubject = new Map(
    classRecord.classSubjects.map((pair) => [pair.subjectId, pair]),
  );
  const classNameByStudent = new Map(
    siblingClasses.flatMap((sibling) =>
      sibling.students.map((enrollment): [string, string] => [
        enrollment.studentId,
        sibling.name,
      ]),
    ),
  );
  const ownStudentIds = new Set(
    classRecord.students.map((enrollment) => enrollment.studentId),
  );
  const assignedTeacherIds = new Set([
    classRecord.homeroomTeacherId,
    ...classRecord.classSubjects.map((pair) => pair.teacherId),
  ]);

  return {
    id: classRecord.id,
    name: classRecord.name,
    gradeLevel: classRecord.gradeLevel,
    academicYearName: classRecord.academicYear.name,
    homeroomTeacherId: classRecord.homeroomTeacherId,
    subjects: subjectList.map((subject) => {
      const pair = pairBySubject.get(subject.id);

      return {
        subjectId: subject.id,
        subjectName: subject.name,
        teacherId: pair?.teacherId ?? null,
        isScheduled: pair ? scheduledIds.has(pair.id) : false,
        isUsed: pair ? usedIds.has(pair.id) : false,
      };
    }),
    students: classRecord.students
      .map(({ student }) => ({
        id: student.id,
        username: student.username,
        fullName: student.fullName,
        className: classRecord.name,
      }))
      .sort((firstStudent, secondStudent) =>
        firstStudent.fullName.localeCompare(secondStudent.fullName),
      ),
    otherStudents: studentList
      .filter((student) => !ownStudentIds.has(student.id))
      .map((student) => ({
        ...student,
        className: classNameByStudent.get(student.id) ?? null,
      })),
    teachers: teacherList
      .filter((teacher) => teacher.isActive || assignedTeacherIds.has(teacher.id))
      .map((teacher) => ({
        ...teacher,
        homeroomClassNames: siblingClasses
          .filter((sibling) => sibling.homeroomTeacherId === teacher.id)
          .map((sibling) => sibling.name),
      })),
    otherClasses: siblingClasses
      .filter((sibling) => sibling.classSubjects.length > 0)
      .map((sibling) => ({
        id: sibling.id,
        name: sibling.name,
        teacherBySubject: Object.fromEntries(
          sibling.classSubjects.map((pair) => [pair.subjectId, pair.teacherId]),
        ),
      })),
  };
}
