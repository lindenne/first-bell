"use server";

import { and, eq, inArray, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { classes, classSubjects, users } from "@/db/schema";
import { createAndSendNotifications } from "@/features/notifications/service";
import type { ActionResult } from "@/features/types";
import { isValidUuid } from "@/lib/access";
import { requireRole, revokeAllUserSessions } from "@/lib/auth";
import { hashPasswordInBackground } from "@/lib/password";
import {
  assignTeacherSchema,
  createUserSchema,
  handOverLessonsSchema,
  resetPasswordSchema,
  setStudentClassSchema,
  updateUserSchema,
} from "@/lib/validators";
import { leaveClasses, moveStudentsToClass } from "./enrollment";
import type { UserRole } from "./types";

export async function createUserAction(input: {
  username: string;
  fullName: string;
  role: UserRole;
  password: string;
  classId: string | null;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = createUserSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid user input",
    };
  }

  const { username, fullName, role, password, classId } = parsed.data;

  try {
    await db.transaction(async (transaction) => {
      const [createdUser] = await transaction
        .insert(users)
        .values({
          username,
          fullName,
          role,
          passwordHash: await hashPasswordInBackground(password),
        })
        .returning();

      if (role === "student" && classId) {
        await moveStudentsToClass(transaction, classId, [createdUser.id]);
      }
    });
  } catch {
    return { ok: false, error: "That username or ID is already taken." };
  }

  revalidatePath("/admin", "layout");

  return { ok: true };
}

export async function updateUserAction(input: {
  userId: string;
  username: string;
  fullName: string;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = updateUserSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Invalid user input" };
  }

  const { userId, username, fullName } = parsed.data;

  try {
    await db
      .update(users)
      .set({ username, fullName })
      .where(eq(users.id, userId));
  } catch {
    return { ok: false, error: "That username or ID is already taken." };
  }

  revalidatePath("/", "layout");

  return { ok: true };
}

export async function setStudentClassAction(input: {
  studentId: string;
  classId: string | null;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = setStudentClassSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Invalid student or class selection." };
  }

  const { studentId, classId } = parsed.data;
  const studentRecord = await db.query.users.findFirst({
    where: and(eq(users.id, studentId), eq(users.role, "student")),
  });

  if (!studentRecord) {
    return { ok: false, error: "Selected user is not a student." };
  }

  await db.transaction(async (transaction) => {
    if (classId) {
      await moveStudentsToClass(transaction, classId, [studentId]);
    } else {
      await leaveClasses(transaction, studentId);
    }
  });

  revalidatePath("/", "layout");

  return { ok: true };
}

/** Gives one teacher a subject in several classes at once. */
export async function assignTeacherAction(input: {
  teacherId: string;
  subjectId: string;
  classIds: string[];
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = assignTeacherSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid class selection.",
    };
  }

  const { teacherId, subjectId, classIds } = parsed.data;
  const [teacherRecord, foundClasses] = await Promise.all([
    db.query.users.findFirst({
      where: and(
        eq(users.id, teacherId),
        eq(users.role, "teacher"),
        eq(users.isActive, true),
      ),
    }),
    db.query.classes.findMany({
      where: inArray(classes.id, classIds),
      columns: { id: true },
    }),
  ]);

  if (!teacherRecord) {
    return { ok: false, error: "Selected user is not an active teacher." };
  }

  if (foundClasses.length !== new Set(classIds).size) {
    return { ok: false, error: "Class not found." };
  }

  await db
    .insert(classSubjects)
    .values(
      foundClasses.map((foundClass) => ({
        classId: foundClass.id,
        subjectId,
        teacherId,
      })),
    )
    .onConflictDoUpdate({
      target: [classSubjects.classId, classSubjects.subjectId],
      set: { teacherId },
    });

  revalidatePath("/", "layout");

  return { ok: true };
}

/** Passes lessons on, for example when a teacher leaves the school. */
export async function handOverLessonsAction(input: {
  teacherId: string;
  newTeacherId: string;
  lessons: Array<{ classId: string; subjectId: string }>;
}): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = handOverLessonsSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Select a valid teacher.",
    };
  }

  const { teacherId, newTeacherId, lessons } = parsed.data;
  const newTeacher = await db.query.users.findFirst({
    where: and(
      eq(users.id, newTeacherId),
      eq(users.role, "teacher"),
      eq(users.isActive, true),
    ),
  });

  if (!newTeacher) {
    return { ok: false, error: "Selected user is not an active teacher." };
  }

  await db
    .update(classSubjects)
    .set({ teacherId: newTeacherId })
    .where(
      and(
        eq(classSubjects.teacherId, teacherId),
        or(
          ...lessons.map((lesson) =>
            and(
              eq(classSubjects.classId, lesson.classId),
              eq(classSubjects.subjectId, lesson.subjectId),
            ),
          ),
        ),
      ),
    );

  revalidatePath("/", "layout");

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

  revalidatePath("/admin", "layout");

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
    .set({ passwordHash: await hashPasswordInBackground(parsed.data.newPassword) })
    .where(eq(users.id, parsed.data.userId));

  // Force reauthentication on all devices after an admin password reset.
  await revokeAllUserSessions(parsed.data.userId);
  revalidatePath("/admin", "layout");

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

  revalidatePath("/admin", "layout");
  revalidatePath("/teacher");
  revalidatePath("/teacher/reports");

  return { ok: true };
}
