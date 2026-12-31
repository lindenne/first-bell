import "dotenv/config";
import { parseArgs } from "node:util";
import { listBackups, restoreBackup, runBackup } from "./backup";
import { createBackupKey } from "./encryption";
import {
  getBackupKey,
  getBackupStore,
  getUploadDirectory,
  requireSetting,
} from "./settings";

const PING_TIMEOUT_MS = 10_000;

/** A monitoring service raises the alarm when this daily signal stops arriving. */
async function reportSuccess() {
  const pingUrl = process.env.BACKUP_PING_URL?.trim();

  if (!pingUrl) {
    return;
  }

  await fetch(pingUrl, { signal: AbortSignal.timeout(PING_TIMEOUT_MS) }).catch(() => {
    console.warn("The backup worked, but BACKUP_PING_URL could not be reached.");
  });
}

async function backUp() {
  const store = getBackupStore();
  const result = await runBackup({
    connectionString: requireSetting("DATABASE_URL"),
    uploadDirectory: getUploadDirectory(),
    store,
    key: getBackupKey(),
  });

  console.log(`Backup saved: ${result.backupName} in ${store.description}`);
  console.log(
    `Database ${Math.ceil(result.databaseBytes / 1024)} KB, ` +
      `${result.newFileCount} new files, ${result.storedFileCount} files in total.`,
  );

  const missingCount = result.missingFiles.length;

  // One lost file must not hide the daily signal, but losing all means a wrong folder.
  if (missingCount > 0 && missingCount === result.mentionedFileCount) {
    throw new Error("None of the uploaded files were found. Check UPLOAD_DIR.");
  }

  if (missingCount > 0) {
    console.warn(`Not found: ${result.missingFiles.join(", ")}`);
  }

  await reportSuccess();
}

async function restore(backupName: string | undefined) {
  // Separate names, so a restore can never point at the live school by accident.
  const result = await restoreBackup({
    connectionString: requireSetting("RESTORE_DATABASE_URL"),
    uploadDirectory: requireSetting("RESTORE_UPLOAD_DIR"),
    store: getBackupStore(),
    key: getBackupKey(),
    backupName,
  });

  console.log(
    `Restored ${result.backupName}: ${result.tableCount} tables and ` +
      `${result.restoredFileCount} files.`,
  );
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { name: { type: "string" } },
  });

  switch (positionals[0]) {
    case "create":
      return backUp();
    case "restore":
      return restore(values.name);
    case "list":
      return console.log((await listBackups(getBackupStore())).join("\n"));
    case "key":
      return console.log(createBackupKey());
    default:
      throw new Error("Choose one of: create, restore, list, key.");
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
