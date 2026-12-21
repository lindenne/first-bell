import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { academicYears, classes, subjects, users } from "@/db/schema";
import { isValidUuid } from "@/lib/access";
import type {
  AdminAcademicYearRow,
  AdminClassDetail,
  AdminClassRow,
  AdminOverviewStats,
  AdminSubjectRow,
  AdminUserRow,
} from "./types";

export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  const [yearList, classList, subjectList, userList] = await Promise.all([
    db.query.academicYears.findMany(),
    db.query.classes.findMany(),
    db.query.subjects.findMany(),
    db.query.users.findMany(),
  ]);

  const activeYear = yearList.find((yearItem) => yearItem.isActive);
  const totalTeachers = userList.filter(
    (userItem) => userItem.role === "teacher",
  ).length;
  const totalStudents = userList.filter(
    (userItem) => userItem.role === "student",
  ).length;

  return {
    activeTermName: activeYear?.name ?? "None",
    totalClasses: classList.length,
    totalSubjects: subjectList.length,
    totalTeachers,
    totalStudents,
  };
}

export async function getAdminClasses(): Promise<AdminClassRow[]> {
  const [classList, subjectList] = await Promise.all([
    db.query.classes.findMany({
      orderBy: [asc(classes.gradeLevel), asc(classes.name)],
      with: {
        academicYear: true,
        homeroomTeacher: true,
        students: true,
        classSubjects: true,
      },
    }),
    db.query.subjects.findMany(),
  ]);

  return classList.map((schoolClass) => ({
    id: schoolClass.id,
    name: schoolClass.name,
    gradeLevel: schoolClass.gradeLevel,
    academicYearName: schoolClass.academicYear.name,
    homeroomTeacherName: schoolClass.homeroomTeacher?.fullName ?? null,
    studentCount: schoolClass.students.length,
    mappedSubjectsCount: schoolClass.classSubjects.length,
    totalSubjectsCount: subjectList.length,
  }));
}

export async function getAdminSubjects(): Promise<AdminSubjectRow[]> {
  const subjectList = await db.query.subjects.findMany({
    orderBy: [asc(subjects.name)],
    with: {
      classSubjects: true,
    },
  });

  return subjectList.map((subjectRecord) => ({
    id: subjectRecord.id,
    code: subjectRecord.code,
    name: subjectRecord.name,
    assignedClassesCount: subjectRecord.classSubjects.length,
  }));
}

export async function getAdminUsers(): Promise<AdminUserRow[]> {
  const userList = await db.query.users.findMany({
    orderBy: [asc(users.role), asc(users.fullName)],
  });

  return userList.map((userRecord) => ({
    id: userRecord.id,
    username: userRecord.username,
    fullName: userRecord.fullName,
    role: userRecord.role,
    isCounselor: userRecord.isCounselor,
    isActive: userRecord.isActive,
  }));
}

export async function getAdminAcademicYears(): Promise<AdminAcademicYearRow[]> {
  const yearList = await db.query.academicYears.findMany({
    orderBy: [desc(academicYears.createdAt)],
    with: {
      classes: true,
    },
  });

  return yearList.map((yearRecord) => ({
    id: yearRecord.id,
    name: yearRecord.name,
    isActive: yearRecord.isActive,
    classCount: yearRecord.classes.length,
  }));
}

export async function getAdminClassDetail(
  classId: string,
): Promise<AdminClassDetail | null> {
  if (!isValidUuid(classId)) {
    return null;
  }

  const [classRecord, allTeachers, allStudents, allSubjects] =
    await Promise.all([
      db.query.classes.findFirst({
        where: eq(classes.id, classId),
        with: {
          academicYear: true,
          classSubjects: {
            with: {
              subject: true,
              teacher: true,
            },
          },
          students: {
            with: {
              student: true,
            },
          },
        },
      }),
      db.query.users.findMany({
        where: and(eq(users.role, "teacher"), eq(users.isActive, true)),
        orderBy: [asc(users.fullName)],
      }),
      db.query.users.findMany({
        where: and(eq(users.role, "student"), eq(users.isActive, true)),
        orderBy: [asc(users.fullName)],
      }),
      db.query.subjects.findMany({
        orderBy: [asc(subjects.name)],
      }),
    ]);

  if (!classRecord) {
    return null;
  }

  const enrolledIds = new Set(
    classRecord.students.map((enrollment) => enrollment.studentId),
  );

  const enrolledStudents = classRecord.students
    .map((enrollment) => ({
      id: enrollment.student.id,
      username: enrollment.student.username,
      fullName: enrollment.student.fullName,
    }))
    .sort((firstStudent, secondStudent) =>
      firstStudent.fullName.localeCompare(secondStudent.fullName),
    );

  const availableStudents = allStudents
    .filter((studentRecord) => !enrolledIds.has(studentRecord.id))
    .map((studentRecord) => ({
      id: studentRecord.id,
      username: studentRecord.username,
      fullName: studentRecord.fullName,
    }));

  const mappedSubjects = classRecord.classSubjects
    .map((pair) => ({
      id: pair.id,
      subjectId: pair.subjectId,
      subjectCode: pair.subject.code,
      subjectName: pair.subject.name,
      teacherId: pair.teacherId,
      teacherName: pair.teacher.fullName,
    }))
    .sort((firstPair, secondPair) =>
      firstPair.subjectName.localeCompare(secondPair.subjectName),
    );

  return {
    id: classRecord.id,
    name: classRecord.name,
    gradeLevel: classRecord.gradeLevel,
    academicYearName: classRecord.academicYear.name,
    homeroomTeacherId: classRecord.homeroomTeacherId,
    mappedSubjects,
    enrolledStudents,
    availableStudents,
    allTeachers: allTeachers.map((teacherRecord) => ({
      id: teacherRecord.id,
      username: teacherRecord.username,
      fullName: teacherRecord.fullName,
    })),
    allSubjects: allSubjects.map((subjectRecord) => ({
      id: subjectRecord.id,
      code: subjectRecord.code,
      name: subjectRecord.name,
    })),
  };
}
