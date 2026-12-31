import path from "node:path";
import { readBackupKey } from "./encryption";
import { createBucketStore, createFolderStore } from "./stores";
import type { BackupStore } from "./types";

export function requireSetting(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`${name} is not set.`);
  }

  return value;
}

export function getUploadDirectory(): string {
  return path.resolve(process.env.UPLOAD_DIR ?? "./uploads");
}

export function getBackupKey(): Buffer {
  return readBackupKey(requireSetting("BACKUP_KEY"));
}

export function getBackupStore(): BackupStore {
  const folder = process.env.BACKUP_DIR?.trim();

  if (folder) {
    return createFolderStore(folder);
  }

  return createBucketStore({
    bucketUrl: requireSetting("BACKUP_BUCKET_URL"),
    accessKeyId: requireSetting("BACKUP_ACCESS_KEY_ID"),
    secretAccessKey: requireSetting("BACKUP_SECRET_ACCESS_KEY"),
    region: process.env.BACKUP_REGION?.trim() || undefined,
  });
}
