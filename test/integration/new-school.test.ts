import "dotenv/config";
import { randomUUID } from "node:crypto";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createFirstAdmin } from "@/db/first-admin";
import { runMigrations } from "@/db/run-migrations";
import * as schema from "@/db/schema";
import { verifyPassword } from "@/lib/password";

const databaseName = `first_bell_test_${randomUUID().replaceAll("-", "")}`;
const adminPool = new Pool({ connectionString: process.env.DATABASE_URL });
const testUrl = new URL(process.env.DATABASE_URL ?? "postgresql://localhost");
testUrl.pathname = `/${databaseName}`;
const connectionString = testUrl.href;
const testPool = new Pool({ connectionString });
const testDatabase = drizzle(testPool, { schema });

describe("setting up a new school", () => {
  beforeAll(async () => {
    await adminPool.query(`CREATE DATABASE ${databaseName}`);
  });

  afterAll(async () => {
    await testPool.end();
    await adminPool.query(`DROP DATABASE IF EXISTS ${databaseName}`);
    await adminPool.end();
  });

  it("builds an empty database and can run again safely, even twice at once", async () => {
    await Promise.all([
      runMigrations({ connectionString }),
      runMigrations({ connectionString }),
    ]);
    await runMigrations({ connectionString });

    expect(await testDatabase.query.users.findMany()).toEqual([]);
  });

  it("creates only one first admin, with a password that works", async () => {
    const results = await Promise.allSettled([
      createFirstAdmin(testDatabase, { username: "tu.satu", fullName: "Satu" }),
      createFirstAdmin(testDatabase, { username: "tu.dua", fullName: "Dua" }),
    ]);
    const createdAdmins = results.filter(
      (result) => result.status === "fulfilled",
    );
    const savedUsers = await testDatabase.query.users.findMany();

    expect(createdAdmins).toHaveLength(1);
    expect(savedUsers).toHaveLength(1);
    expect(savedUsers[0].role).toBe("admin");
    expect(createdAdmins[0].value.password).toHaveLength(16);
    expect(
      await verifyPassword(
        createdAdmins[0].value.password,
        savedUsers[0].passwordHash,
      ),
    ).toBe(true);
  });

  it("adopts an older database only when asked, and keeps its data", async () => {
    await testPool.query("DROP SCHEMA drizzle CASCADE");

    await expect(runMigrations({ connectionString })).rejects.toThrow("--adopt");
    await runMigrations({ connectionString, shouldAdoptExisting: true });
    await runMigrations({ connectionString });

    expect(await testDatabase.query.users.findMany()).toHaveLength(1);
  });
});
