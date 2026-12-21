import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalForDatabase = globalThis as unknown as {
  postgresPool?: Pool;
};

// Reuse a single pool across hot reloads in development to avoid exhausting Postgres connections.
export const postgresPool =
  globalForDatabase.postgresPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDatabase.postgresPool = postgresPool;
}

export const db = drizzle(postgresPool, { schema });
