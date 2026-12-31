import { spawn } from "node:child_process";

/** Passed as environment values, because command arguments are visible to other users. */
function getConnectionEnvironment(connectionString: string): NodeJS.ProcessEnv {
  const url = new URL(connectionString);
  const sslMode = url.searchParams.get("sslmode");

  return {
    ...process.env,
    PGHOST: url.hostname.replace(/^\[|\]$/g, ""),
    PGPORT: url.port || "5432",
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
    // Node accepts "no-verify", which the PostgreSQL tools call "require".
    ...(sslMode ? { PGSSLMODE: sslMode === "no-verify" ? "require" : sslMode } : {}),
  };
}

interface RunToolInput {
  command: string;
  args: string[];
  environment?: NodeJS.ProcessEnv;
  input?: Buffer;
}

function runTool({ command, args, environment, input }: RunToolInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { env: environment ?? process.env });
    const output: Buffer[] = [];
    const messages: Buffer[] = [];

    child.stdout.on("data", (chunk: Buffer) => output.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => messages.push(chunk));
    child.on("error", (error: NodeJS.ErrnoException) => {
      reject(
        error.code === "ENOENT"
          ? new Error(`${command} is missing. Install the PostgreSQL 17 client tools.`)
          : error,
      );
    });
    child.on("close", (exitCode) => {
      if (exitCode === 0) {
        resolve(Buffer.concat(output));
      } else {
        reject(new Error(`${command} failed: ${Buffer.concat(messages).toString().trim()}`));
      }
    });
    // The tool may stop reading early. Its exit code already reports that failure.
    child.stdin.on("error", () => {});
    child.stdin.end(input);
  });
}

export async function dumpDatabase(connectionString: string): Promise<Buffer> {
  const dump = await runTool({
    command: "pg_dump",
    args: ["--format=custom", "--no-owner", "--no-privileges"],
    environment: getConnectionEnvironment(connectionString),
  });

  // Reading the table of contents proves the copy is complete enough to open.
  await runTool({ command: "pg_restore", args: ["--list"], input: dump });

  return dump;
}

export async function loadDatabase(
  connectionString: string,
  dump: Buffer,
): Promise<void> {
  const environment = getConnectionEnvironment(connectionString);

  await runTool({
    command: "pg_restore",
    args: [
      "--no-owner",
      "--no-privileges",
      "--exit-on-error",
      "--single-transaction",
      `--dbname=${environment.PGDATABASE}`,
    ],
    environment,
    input: dump,
  });
}
