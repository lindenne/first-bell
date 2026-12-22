import "dotenv/config";
import { parseArgs } from "node:util";
import { runMigrations } from "./run-migrations";

async function main() {
  const { values } = parseArgs({ options: { adopt: { type: "boolean" } } });
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is not set.");
  }

  await runMigrations({ connectionString, shouldAdoptExisting: values.adopt });
  console.log("Database is up to date.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
