import { inArray, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { attachments, schoolProfiles } from "@/db/schema";
import { removeStoredFile } from "./storage";

export async function findStorageKeys(
  condition: SQL | undefined,
): Promise<string[]> {
  if (!condition) {
    return [];
  }

  const files = await db
    .selectDistinct({ storageKey: attachments.storageKey })
    .from(attachments)
    .where(condition);

  return files.map((file) => file.storageKey);
}

/** Call after the rows are gone. Removes only the files that nothing uses any more. */
export async function deleteUnusedFiles(storageKeys: string[]): Promise<void> {
  if (storageKeys.length === 0) {
    return;
  }

  // One post sent to several classes shares a single file, so check who still needs it.
  const [attachedFiles, logos] = await Promise.all([
    findStorageKeys(inArray(attachments.storageKey, storageKeys)),
    db
      .select({ storageKey: schoolProfiles.logoStorageKey })
      .from(schoolProfiles)
      .where(inArray(schoolProfiles.logoStorageKey, storageKeys)),
  ]);

  const usedKeys = new Set([
    ...attachedFiles,
    ...logos.map((logo) => logo.storageKey),
  ]);

  await Promise.all(
    storageKeys
      .filter((storageKey) => !usedKeys.has(storageKey))
      .map(removeStoredFile),
  );
}
