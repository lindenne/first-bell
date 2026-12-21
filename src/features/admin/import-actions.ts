"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { academicYears, classSubjects, subjects, users } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { generatePassword } from "@/lib/generate-password";
import { hashPasswordInBackground } from "@/lib/password";
import { importPeopleSchema, runImportSchema } from "@/lib/validators";
import { moveStudentsToClass } from "./enrollment";
import { MAX_IMPORT_ROWS, planImport, readImportLines } from "./import-plan";
import { getActiveLessons } from "./lesson-queries";
import type {
  ImportKind,
  ImportPlanRow,
  ImportPreviewResult,
  ImportRunResult,
  ImportSnapshot,
} from "./types";

async function getImportSnapshot(): Promise<ImportSnapshot> {
  const [userList, subjectList, activeYear, lessons] = await Promise.all([
    db.query.users.findMany({
      columns: { id: true, username: true, role: true },
    }),
    db.query.subjects.findMany({ orderBy: [subjects.name] }),
    db.query.academicYears.findFirst({
      where: eq(academicYears.isActive, true),
      with: {
        classes: {
          columns: { id: true, name: true },
          with: { students: { columns: { studentId: true } } },
        },
      },
    }),
    getActiveLessons(),
  ]);
  const classList = activeYear?.classes ?? [];

  return {
    users: userList,
    subjects: subjectList,
    classes: classList.map(({ id, name }) => ({ id, name })),
    classIdByStudentId: Object.fromEntries(
      classList.flatMap((schoolClass) =>
        schoolClass.students.map((enrollment) => [
          enrollment.studentId,
          schoolClass.id,
        ]),
      ),
    ),
    lessons,
  };
}

async function planFromText(
  kind: ImportKind,
  text: string,
): Promise<{ error: string } | { rows: ImportPlanRow[] }> {
  const lines = readImportLines(text);

  if (lines.length === 0) {
    return { error: "Paste the list or choose a CSV file." };
  }

  if (lines.length > MAX_IMPORT_ROWS) {
    return { error: `Import at most ${MAX_IMPORT_ROWS} rows at a time.` };
  }

  return { rows: planImport(kind, lines, await getImportSnapshot()) };
}

export async function previewImportAction(input: {
  kind: ImportKind;
  text: string;
}): Promise<ImportPreviewResult> {
  await requireRole("admin");
  const parsed = importPeopleSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid import.",
    };
  }

  const plan = await planFromText(parsed.data.kind, parsed.data.text);

  if ("error" in plan) {
    return { ok: false, error: plan.error };
  }

  return {
    ok: true,
    rows: plan.rows.map((row) => ({
      lineNumber: row.lineNumber,
      username: row.username,
      fullName: row.fullName,
      status: row.status,
      problem: row.problem,
      problemValue: row.problemValue,
      classNames: row.classNames,
      subjectName: row.subjectName,
      movedFrom: row.movedFrom,
      replacedTeachers: row.replacedTeachers,
    })),
  };
}

/** Saves every row without a problem, all together or not at all. */
export async function runImportAction(input: {
  kind: ImportKind;
  text: string;
  sharedPassword: string | null;
}): Promise<ImportRunResult> {
  await requireRole("admin");
  const parsed = runImportSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid import.",
    };
  }

  const { kind, text, sharedPassword } = parsed.data;
  const plan = await planFromText(kind, text);

  if ("error" in plan) {
    return { ok: false, error: plan.error };
  }

  const goodRows = plan.rows.filter((row) => row.status !== "problem");
  const newRows = goodRows.filter((row) => row.status === "new");
  const changedRows = goodRows.filter((row) => row.status === "changed");
  const newAccounts = await Promise.all(
    newRows.map(async (row) => {
      const password = row.password ?? sharedPassword ?? generatePassword();

      return {
        row,
        password,
        passwordHash: await hashPasswordInBackground(password),
      };
    }),
  );

  try {
    await db.transaction(async (transaction) => {
      const createdUsers =
        newAccounts.length > 0
          ? await transaction
              .insert(users)
              .values(
                newAccounts.map(({ row, passwordHash }) => ({
                  username: row.username,
                  fullName: row.fullName,
                  role: kind,
                  passwordHash,
                })),
              )
              .returning({ id: users.id, username: users.username })
          : [];
      const createdIds = new Map(
        createdUsers.map((user) => [user.username.toLowerCase(), user.id]),
      );
      const studentIdsByClass = new Map<string, string[]>();

      for (const row of [...newRows, ...changedRows]) {
        const userId = row.userId ?? createdIds.get(row.username.toLowerCase());

        if (!userId) {
          throw new Error(`No account for line ${row.lineNumber}`);
        }

        if (kind === "student") {
          for (const classId of row.classIds) {
            studentIdsByClass.set(classId, [
              ...(studentIdsByClass.get(classId) ?? []),
              userId,
            ]);
          }
        } else if (row.subjectId && row.classIds.length > 0) {
          const { subjectId } = row;

          await transaction
            .insert(classSubjects)
            .values(
              Array.from(new Set(row.classIds), (classId) => ({
                classId,
                subjectId,
                teacherId: userId,
              })),
            )
            .onConflictDoUpdate({
              target: [classSubjects.classId, classSubjects.subjectId],
              set: { teacherId: userId },
            });
        }
      }

      for (const [classId, studentIds] of studentIdsByClass) {
        await moveStudentsToClass(transaction, classId, studentIds);
      }
    });
  } catch (error) {
    console.error("Import failed", error);

    return { ok: false, error: "Failed to save the import." };
  }

  revalidatePath("/", "layout");

  return {
    ok: true,
    createdCount: newRows.length,
    changedCount: changedRows.length,
    skippedCount: plan.rows.length - goodRows.length,
    credentials: newAccounts.map(({ row, password }) => ({
      username: row.username,
      fullName: row.fullName,
      className: row.classNames.join(" "),
      password,
    })),
  };
}
