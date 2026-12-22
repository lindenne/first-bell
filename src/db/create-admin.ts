import "dotenv/config";
import { parseArgs } from "node:util";
import { ZodError } from "zod";
import { createFirstAdmin } from "./first-admin";
import { db, postgresPool } from "./index";

const USAGE =
  'Usage: pnpm db:create-admin --username <username> --name "<full name>"';

async function main() {
  const { values } = parseArgs({
    options: { username: { type: "string" }, name: { type: "string" } },
  });

  if (!values.username || !values.name) {
    throw new Error(USAGE);
  }

  const { username, password } = await createFirstAdmin(db, {
    username: values.username,
    fullName: values.name,
  });

  console.log("First admin created. This password is shown only once.");
  console.log(`  Username: ${username}`);
  console.log(`  Password: ${password}`);
  console.log("Sign in and change it from the account menu.");
}

main()
  .catch((error: unknown) => {
    if (error instanceof ZodError) {
      console.error("Use 2 to 60 characters for the username and 2 to 120 for the name.");
    } else {
      console.error(error instanceof Error ? error.message : error);
    }

    process.exitCode = 1;
  })
  .finally(() => postgresPool.end());
