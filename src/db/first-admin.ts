import { eq, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { generatePassword } from "../lib/generate-password";
import { hashPasswordInBackground } from "../lib/password";
import { createUserSchema } from "../lib/validators";
import * as schema from "./schema";

const FIRST_ADMIN_LOCK_ID = 7_140_234;
const ADMIN_PASSWORD_LENGTH = 16;

interface FirstAdminInput {
  username: string;
  fullName: string;
}

interface FirstAdminResult {
  username: string;
  password: string;
}

/** Creates the first admin with a random password. Later admins are added in the app. */
export async function createFirstAdmin(
  database: NodePgDatabase<typeof schema>,
  input: FirstAdminInput,
): Promise<FirstAdminResult> {
  const { username, fullName } = createUserSchema
    .pick({ username: true, fullName: true })
    .parse(input);
  const password = generatePassword(ADMIN_PASSWORD_LENGTH);
  const passwordHash = await hashPasswordInBackground(password);

  await database.transaction(async (transaction) => {
    // Without the lock, two runs at once could both see no admin and create one each.
    await transaction.execute(
      sql`SELECT pg_advisory_xact_lock(${FIRST_ADMIN_LOCK_ID})`,
    );

    const existingAdmin = await transaction.query.users.findFirst({
      where: eq(schema.users.role, "admin"),
      columns: { id: true },
    });

    if (existingAdmin) {
      throw new Error(
        "This school already has an admin. Add more admins from the Users page.",
      );
    }

    const createdUsers = await transaction
      .insert(schema.users)
      .values({ username, passwordHash, fullName, role: "admin" })
      .onConflictDoNothing({ target: schema.users.username })
      .returning({ id: schema.users.id });

    if (createdUsers.length === 0) {
      throw new Error(`The username "${username}" is already taken.`);
    }
  });

  return { username, password };
}
