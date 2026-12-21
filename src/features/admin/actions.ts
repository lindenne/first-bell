"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  academicYears,
  classes,
  classStudents,
  classSubjects,
  subjects,
  users,
} from "@/db/schema";
import type { CsvImportActionResult } from "@/features/admin/types";
import { createAndSendNotifications } from "@/features/notifications/service";
import type { ActionResult } from "@/features/types";
import { isValidUuid } from "@/lib/access";
import { requireRole, revokeAllUserSessions } from "@/lib/auth";
import { parseStudentsCsv } from "@/lib/csv";
import { hashPassword } from "@/lib/password";
import {
  classEnrollmentSchema,
  createAcademicYearSchema,
  createClassSchema,
  createSubjectSchema,
  createUserSchema,
  importStudentsCsvSchema,
  resetPasswordSchema,
  updateClassHomeroomSchema,
  upsertClassSubjectSchema,
} from "@/lib/validators";

export async function createAcademicYearAction(input: {
  name: string;
  setActive?: boolean;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = createAcademicYearSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid academic year",
    };
  }

  const { name, setActive } = parsed.data;

  try {
    if (setActive) {
      await db.update(academicYears).set({ isActive: false });
    }

    await db.insert(academicYears).values({ name, isActive: setActive });
  } catch {
    return { ok: false, error: "An academic year with that name already exists." };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/academic-years");

  return { ok: true };
}

export async function setActiveAcademicYearAction(
  academicYearId: string,
): Promise<ActionResult> {
  await requireRole("admin");
  if (!isValidUuid(academicYearId)) {
    return { ok: false, error: "Invalid academic year ID." };
  }

  await db.update(academicYears).set({ isActive: false });
  await db
    .update(academicYears)
    .set({ isActive: true })
    .where(eq(academicYears.id, academicYearId));

  revalidatePath("/admin");
  revalidatePath("/admin/academic-years");

  return { ok: true };
}

export async function createClassAction(input: {
  name: string;
  gradeLevel: number;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = createClassSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid class input",
    };
  }

  const activeYear = await db.query.academicYears.findFirst({
    where: eq(academicYears.isActive, true),
  });

  if (!activeYear) {
    return { ok: false, error: "Create and activate an academic year first." };
  }

  try {
    await db.insert(classes).values({
      academicYearId: activeYear.id,
      name: parsed.data.name,
      gradeLevel: parsed.data.gradeLevel,
    });
  } catch {
    return {
      ok: false,
      error: "A class with that name already exists in the active term.",
    };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/classes");

  return { ok: true };
}

export async function createSubjectAction(input: {
  code: string;
  name: string;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = createSubjectSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid subject input",
    };
  }

  try {
    await db.insert(subjects).values({
      code: parsed.data.code,
      name: parsed.data.name,
    });
  } catch {
    return { ok: false, error: "A subject with that code already exists." };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/subjects");

  return { ok: true };
}

export async function createUserAction(input: {
  username: string;
  fullName: string;
  role: "admin" | "teacher" | "student";
  password: string;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = createUserSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid user input",
    };
  }

  try {
    await db.insert(users).values({
      username: parsed.data.username,
      fullName: parsed.data.fullName,
      role: parsed.data.role,
      passwordHash: hashPassword(parsed.data.password),
    });
  } catch {
    return { ok: false, error: "That username or ID is already taken." };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/users");

  return { ok: true };
}

export async function toggleUserActiveAction(
  userId: string,
): Promise<ActionResult> {
  const adminUser = await requireRole("admin");

  if (!isValidUuid(userId)) {
    return { ok: false, error: "Invalid user ID." };
  }

  if (userId === adminUser.id) {
    return { ok: false, error: "You cannot deactivate your own account." };
  }

  const targetUser = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  if (!targetUser) {
    return { ok: false, error: "User not found." };
  }

  const nextActiveState = !targetUser.isActive;
  await db
    .update(users)
    .set({ isActive: nextActiveState })
    .where(eq(users.id, userId));

  if (!nextActiveState) {
    // Revoke active sessions immediately when an account is disabled.
    await revokeAllUserSessions(userId);
  }

  revalidatePath("/admin/users");

  return { ok: true };
}

export async function resetUserPasswordAction(input: {
  userId: string;
  newPassword: string;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = resetPasswordSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid password",
    };
  }

  await db
    .update(users)
    .set({ passwordHash: hashPassword(parsed.data.newPassword) })
    .where(eq(users.id, parsed.data.userId));

  // Force reauthentication on all devices after an admin password reset.
  await revokeAllUserSessions(parsed.data.userId);
  revalidatePath("/admin/users");

  return { ok: true };
}

export async function toggleTeacherCounselorAction(
  userId: string,
): Promise<ActionResult> {
  await requireRole("admin");

  if (!isValidUuid(userId)) {
    return { ok: false, error: "Invalid user ID." };
  }

  const targetUser = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  if (!targetUser || targetUser.role !== "teacher") {
    return {
      ok: false,
      error: "Only teacher accounts can be assigned as School Counselor (Guru BK).",
    };
  }

  const nextCounselorState = !targetUser.isCounselor;

  await db
    .update(users)
    .set({ isCounselor: nextCounselorState })
    .where(eq(users.id, userId));

  await createAndSendNotifications([
    {
      userId: targetUser.id,
      type: "admin_notice",
      title: nextCounselorState
        ? "Assigned as Guru BK"
        : "Removed from Guru BK role",
      body: nextCounselorState
        ? "You can now view and handle anonymous bullying reports."
        : "Your Guru BK counselor role was updated by school admin.",
      href: nextCounselorState ? "/teacher/reports" : "/teacher",
    },
  ]);

  revalidatePath("/admin/users");
  revalidatePath("/teacher");
  revalidatePath("/teacher/reports");

  return { ok: true };
}

export async function updateClassHomeroomAction(input: {
  classId: string;
  homeroomTeacherId: string | null;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = updateClassHomeroomSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Invalid homeroom teacher selection." };
  }

  const { classId, homeroomTeacherId } = parsed.data;

  if (homeroomTeacherId) {
    const teacherRecord = await db.query.users.findFirst({
      where: and(
        eq(users.id, homeroomTeacherId),
        eq(users.role, "teacher"),
        eq(users.isActive, true),
      ),
    });

    if (!teacherRecord) {
      return { ok: false, error: "Selected teacher was not found." };
    }
  }

  await db
    .update(classes)
    .set({ homeroomTeacherId })
    .where(eq(classes.id, classId));

  revalidatePath("/admin/classes");
  revalidatePath(`/admin/classes/${classId}`);
  revalidatePath("/student");

  return { ok: true };
}

export async function upsertClassSubjectAction(input: {
  classId: string;
  subjectId: string;
  teacherId: string;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = upsertClassSubjectSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Select both a subject and a teacher." };
  }

  const { classId, subjectId, teacherId } = parsed.data;
  const teacherRecord = await db.query.users.findFirst({
    where: and(
      eq(users.id, teacherId),
      eq(users.role, "teacher"),
      eq(users.isActive, true),
    ),
  });

  if (!teacherRecord) {
    return { ok: false, error: "Selected user is not an active teacher." };
  }

  const existingPair = await db.query.classSubjects.findFirst({
    where: and(
      eq(classSubjects.classId, classId),
      eq(classSubjects.subjectId, subjectId),
    ),
  });

  if (existingPair) {
    await db
      .update(classSubjects)
      .set({ teacherId })
      .where(eq(classSubjects.id, existingPair.id));
  } else {
    await db.insert(classSubjects).values({ classId, subjectId, teacherId });
  }

  revalidatePath("/admin/classes");
  revalidatePath(`/admin/classes/${classId}`);
  revalidatePath("/admin/subjects");
  revalidatePath("/teacher");
  revalidatePath("/student");

  return { ok: true };
}

export async function removeClassSubjectAction(input: {
  classSubjectId: string;
  classId: string;
}): Promise<ActionResult> {
  await requireRole("admin");

  if (!isValidUuid(input.classSubjectId) || !isValidUuid(input.classId)) {
    return { ok: false, error: "Invalid subject mapping ID." };
  }

  await db
    .delete(classSubjects)
    .where(
      and(
        eq(classSubjects.id, input.classSubjectId),
        eq(classSubjects.classId, input.classId),
      ),
    );

  revalidatePath("/admin/classes");
  revalidatePath(`/admin/classes/${input.classId}`);
  revalidatePath("/admin/subjects");
  revalidatePath("/teacher");
  revalidatePath("/student");

  return { ok: true };
}

export async function enrollStudentAction(input: {
  classId: string;
  studentId: string;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = classEnrollmentSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Invalid student or class selection." };
  }

  const { classId, studentId } = parsed.data;
  const studentRecord = await db.query.users.findFirst({
    where: and(eq(users.id, studentId), eq(users.role, "student")),
  });

  if (!studentRecord) {
    return { ok: false, error: "Selected user is not a student." };
  }

  await db
    .insert(classStudents)
    .values({ classId, studentId })
    .onConflictDoNothing();

  revalidatePath("/admin/classes");
  revalidatePath(`/admin/classes/${classId}`);
  revalidatePath("/student");
  revalidatePath("/teacher");

  return { ok: true };
}

export async function removeStudentFromClassAction(input: {
  classId: string;
  studentId: string;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = classEnrollmentSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Invalid enrollment parameters." };
  }

  await db
    .delete(classStudents)
    .where(
      and(
        eq(classStudents.classId, parsed.data.classId),
        eq(classStudents.studentId, parsed.data.studentId),
      ),
    );

  revalidatePath("/admin/classes");
  revalidatePath(`/admin/classes/${parsed.data.classId}`);
  revalidatePath("/student");
  revalidatePath("/teacher");

  return { ok: true };
}

export async function importStudentsCsvAction(input: {
  csvText: string;
  defaultPassword: string;
}): Promise<CsvImportActionResult> {
  await requireRole("admin");
  const parsed = importStudentsCsvSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid CSV import input.",
    };
  }

  const csvResult = parseStudentsCsv(parsed.data.csvText);
  if (csvResult.rows.length === 0) {
    return {
      ok: false,
      error: csvResult.errors[0] ?? "No valid student rows found in CSV.",
    };
  }

  const activeYear = await db.query.academicYears.findFirst({
    where: eq(academicYears.isActive, true),
    with: {
      classes: true,
    },
  });

  const classIdByName = new Map(
    (activeYear?.classes ?? []).map((schoolClass) => [
      schoolClass.name.toLowerCase(),
      schoolClass.id,
    ]),
  );

  let createdCount = 0;
  let enrolledCount = 0;
  let skippedCount = 0;
  const warnings = [...csvResult.errors];

  for (const row of csvResult.rows) {
    const existingUser = await db.query.users.findFirst({
      where: eq(users.username, row.username),
    });

    let studentId: string;

    if (existingUser) {
      if (existingUser.role !== "student") {
        skippedCount += 1;
        warnings.push(
          `Line ${row.lineNumber}: "${row.username}" already exists as a non-student account.`,
        );
        continue;
      }
      studentId = existingUser.id;
      skippedCount += 1;
    } else {
      const rawPassword = row.password ?? parsed.data.defaultPassword;
      if (rawPassword.length < 6) {
        skippedCount += 1;
        warnings.push(
          `Line ${row.lineNumber}: password for "${row.username}" is shorter than 6 characters.`,
        );
        continue;
      }

      const [createdStudent] = await db
        .insert(users)
        .values({
          username: row.username,
          fullName: row.fullName,
          role: "student",
          passwordHash: hashPassword(rawPassword),
        })
        .returning();

      studentId = createdStudent.id;
      createdCount += 1;
    }

    if (row.className) {
      const matchedClassId = classIdByName.get(row.className.toLowerCase());
      if (matchedClassId) {
        await db
          .insert(classStudents)
          .values({ classId: matchedClassId, studentId })
          .onConflictDoNothing();
        enrolledCount += 1;
      } else {
        warnings.push(
          `Line ${row.lineNumber}: class "${row.className}" was not found in the active term.`,
        );
      }
    }
  }

  if (createdCount > 0 || enrolledCount > 0) {
    const activeAdmins = await db.query.users.findMany({
      where: and(eq(users.role, "admin"), eq(users.isActive, true)),
      columns: { id: true },
    });

    await createAndSendNotifications(
      activeAdmins.map((adminRecord) => ({
        userId: adminRecord.id,
        type: "admin_notice" as const,
        title: "Student CSV import finished",
        body: `Created ${createdCount} students and enrolled ${enrolledCount}.`,
        href: "/admin/users",
      })),
    );
  }

  revalidatePath("/admin");
  revalidatePath("/admin/users");
  revalidatePath("/admin/classes");

  return {
    ok: true,
    createdCount,
    enrolledCount,
    skippedCount,
    warnings,
  };
}
