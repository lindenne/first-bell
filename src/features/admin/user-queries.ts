import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { academicYears, subjects, users } from "@/db/schema";
import { getActiveLessons } from "./lesson-queries";
import type {
  AdminOption,
  AdminLesson,
  AdminUserDetail,
  AdminUserRow,
} from "./types";

interface Directory {
  users: AdminUserRow[];
  classes: AdminOption[];
  classIdByStudent: Map<string, string>;
  lessons: AdminLesson[];
}

async function getDirectory(): Promise<Directory> {
  const [userList, activeYear, lessons] = await Promise.all([
    db.query.users.findMany({
      orderBy: [asc(users.fullName)],
      columns: { passwordHash: false },
    }),
    db.query.academicYears.findFirst({
      where: eq(academicYears.isActive, true),
      with: { classes: { with: { students: true } } },
    }),
    getActiveLessons(),
  ]);
  const classList = (activeYear?.classes ?? []).sort((firstClass, secondClass) =>
    firstClass.name.localeCompare(secondClass.name),
  );
  const classById = new Map(
    classList.map((schoolClass) => [schoolClass.id, schoolClass]),
  );
  const classIdByStudent = new Map(
    classList.flatMap((schoolClass) =>
      schoolClass.students.map((enrollment): [string, string] => [
        enrollment.studentId,
        schoolClass.id,
      ]),
    ),
  );

  return {
    lessons,
    classIdByStudent,
    classes: classList.map(({ id, name }) => ({ id, name })),
    users: userList.map((user) => ({
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
      isCounselor: user.isCounselor,
      isActive: user.isActive,
      className:
        classById.get(classIdByStudent.get(user.id) ?? "")?.name ?? null,
      homeroomClassNames: classList
        .filter((schoolClass) => schoolClass.homeroomTeacherId === user.id)
        .map((schoolClass) => schoolClass.name),
      lessonCount: lessons.filter((lesson) => lesson.teacherId === user.id)
        .length,
    })),
  };
}

export async function getAdminUsersPage(): Promise<{
  users: AdminUserRow[];
  classes: AdminOption[];
}> {
  const directory = await getDirectory();

  return { users: directory.users, classes: directory.classes };
}

export async function getAdminUserDetail(
  userId: string,
  adminId: string,
): Promise<AdminUserDetail | null> {
  const [directory, subjectList] = await Promise.all([
    getDirectory(),
    db.query.subjects.findMany({ orderBy: [asc(subjects.name)] }),
  ]);
  const user = directory.users.find((candidate) => candidate.id === userId);

  if (!user) {
    return null;
  }

  return {
    ...user,
    classId: directory.classIdByStudent.get(user.id) ?? null,
    isSelf: user.id === adminId,
    classes: directory.classes,
    subjects: subjectList.map(({ id, name }) => ({ id, name })),
    otherTeachers: directory.users
      .filter(
        (other) =>
          other.role === "teacher" && other.isActive && other.id !== userId,
      )
      .map((other) => ({ id: other.id, name: other.fullName })),
    lessons: directory.lessons,
  };
}
