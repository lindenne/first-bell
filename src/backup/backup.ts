import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Client } from "pg";
import { decryptBackup, encryptBackup } from "./encryption";
import { dumpDatabase, loadDatabase } from "./postgres-tools";
import type { BackupResult, BackupStore, RestoreResult } from "./types";

const DAILY_PREFIX = "daily/";
const MONTHLY_PREFIX = "monthly/";
const FILES_PREFIX = "files/";

interface BackupInput {
  connectionString: string;
  uploadDirectory: string;
  store: BackupStore;
  key: Buffer;
  now?: Date;
}

async function queryDatabase<RowType extends object>(
  connectionString: string,
  sql: string,
): Promise<RowType[]> {
  const client = new Client({ connectionString });
  await client.connect();

  try {
    return (await client.query<RowType>(sql)).rows;
  } finally {
    await client.end();
  }
}

async function listUploads(uploadDirectory: string): Promise<string[]> {
  try {
    const entries = await readdir(uploadDirectory, { withFileTypes: true });

    return entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
  } catch (error) {
    // A new school has no folder until the first upload.
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }

    throw error;
  }
}

export async function runBackup({
  connectionString,
  uploadDirectory,
  store,
  key,
  now = new Date(),
}: BackupInput): Promise<BackupResult> {
  async function save(name: string, content: Buffer) {
    await store.put(name, encryptBackup(content, name, key));
  }

  // The database goes first, so every file it mentions is copied after it.
  const dump = await dumpDatabase(connectionString);
  const backupName = `${DAILY_PREFIX}${now.toISOString().replaceAll(":", "-")}.dump`;
  await save(backupName, dump);

  const monthlyName = `${MONTHLY_PREFIX}${now.toISOString().slice(0, 7)}.dump`;
  const monthlyNames = await store.list(MONTHLY_PREFIX);

  if (!monthlyNames.includes(monthlyName)) {
    await save(monthlyName, dump);
  }

  // Uploads never change after they are saved, so each one is copied once.
  const storedNames = new Set(await store.list(FILES_PREFIX));
  let newFileCount = 0;

  for (const fileName of await listUploads(uploadDirectory)) {
    const storedName = `${FILES_PREFIX}${fileName}`;

    if (storedNames.has(storedName)) {
      continue;
    }

    try {
      await save(storedName, await readFile(path.join(uploadDirectory, fileName)));
      storedNames.add(storedName);
      newFileCount += 1;
    } catch (error) {
      // Someone deleted it in the app a moment ago.
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        throw error;
      }
    }
  }

  const mentionedFiles = await queryDatabase<{ storage_key: string }>(
    connectionString,
    `SELECT storage_key FROM attachments
     UNION SELECT logo_storage_key FROM school_profiles WHERE logo_storage_key IS NOT NULL`,
  );

  return {
    backupName,
    databaseBytes: dump.length,
    newFileCount,
    storedFileCount: storedNames.size,
    mentionedFileCount: mentionedFiles.length,
    missingFiles: mentionedFiles
      .map((file) => file.storage_key)
      .filter((fileName) => !storedNames.has(`${FILES_PREFIX}${fileName}`)),
  };
}

export async function listBackups(store: BackupStore): Promise<string[]> {
  return [...(await store.list(MONTHLY_PREFIX)), ...(await store.list(DAILY_PREFIX))];
}

interface RestoreInput extends Omit<BackupInput, "now"> {
  /** The newest daily backup when left out. */
  backupName?: string;
}

async function countTables(connectionString: string): Promise<number> {
  const [{ count }] = await queryDatabase<{ count: number }>(
    connectionString,
    `SELECT count(*)::int AS count FROM information_schema.tables
     WHERE table_schema NOT IN ('pg_catalog', 'information_schema')`,
  );

  return count;
}

export async function restoreBackup({
  connectionString,
  uploadDirectory,
  store,
  key,
  backupName,
}: RestoreInput): Promise<RestoreResult> {
  const chosenName = backupName ?? (await store.list(DAILY_PREFIX)).at(-1);

  if (!chosenName) {
    throw new Error(`There are no backups in ${store.description}.`);
  }

  // Restoring over a school in use would destroy newer work.
  if ((await countTables(connectionString)) > 0) {
    throw new Error("The database to restore into is not empty. Create a new one.");
  }

  const dump = decryptBackup(await store.get(chosenName), chosenName, key);
  await loadDatabase(connectionString, dump);

  await mkdir(uploadDirectory, { recursive: true });
  const existingFiles = new Set(await listUploads(uploadDirectory));
  let restoredFileCount = 0;

  for (const storedName of await store.list(FILES_PREFIX)) {
    const fileName = path.basename(storedName);

    if (existingFiles.has(fileName)) {
      continue;
    }

    const content = decryptBackup(await store.get(storedName), storedName, key);
    await writeFile(path.join(uploadDirectory, fileName), content);
    restoredFileCount += 1;
  }

  return {
    backupName: chosenName,
    tableCount: await countTables(connectionString),
    restoredFileCount,
  };
}
