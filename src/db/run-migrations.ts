import path from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";

const MIGRATIONS_FOLDER = path.resolve(process.cwd(), "drizzle");
const MIGRATION_LOCK_ID = 7_140_233;

interface RunMigrationsInput {
  connectionString: string;
  /** Treats the tables already in the database as the result of the first migration. */
  shouldAdoptExisting?: boolean;
}

async function hasTable(client: Client, tableName: string): Promise<boolean> {
  const { rows } = await client.query<{ found: boolean }>(
    "SELECT to_regclass($1) IS NOT NULL AS found",
    [tableName],
  );

  return rows[0].found;
}

async function hasMigrationHistory(client: Client): Promise<boolean> {
  if (!(await hasTable(client, "drizzle.__drizzle_migrations"))) {
    return false;
  }

  const { rows } = await client.query(
    "SELECT 1 FROM drizzle.__drizzle_migrations LIMIT 1",
  );

  return rows.length > 0;
}

async function recordFirstMigration(client: Client): Promise<void> {
  const [firstMigration] = readMigrationFiles({
    migrationsFolder: MIGRATIONS_FOLDER,
  });

  await client.query("CREATE SCHEMA IF NOT EXISTS drizzle");
  await client.query(`
    CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
      id SERIAL PRIMARY KEY,
      hash text NOT NULL,
      created_at bigint
    )
  `);
  await client.query(
    "INSERT INTO drizzle.__drizzle_migrations (hash, created_at) VALUES ($1, $2)",
    [firstMigration.hash, firstMigration.folderMillis],
  );
}

export async function runMigrations({
  connectionString,
  shouldAdoptExisting = false,
}: RunMigrationsInput): Promise<void> {
  const client = new Client({ connectionString });
  await client.connect();

  try {
    // Two copies of the app may deploy together, and only one may change tables at a time.
    await client.query("SELECT pg_advisory_lock($1)", [MIGRATION_LOCK_ID]);

    const isUntracked =
      (await hasTable(client, "public.users")) &&
      !(await hasMigrationHistory(client));

    if (isUntracked && !shouldAdoptExisting) {
      throw new Error(
        "This database has tables but no migration history. If they match the first " +
          "migration, run `pnpm db:migrate --adopt` once.",
      );
    }

    if (isUntracked) {
      await recordFirstMigration(client);
    }

    await migrate(drizzle(client), { migrationsFolder: MIGRATIONS_FOLDER });
  } finally {
    // Closing the connection also releases the lock.
    await client.end();
  }
}
