import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const FORMAT_MARK = Buffer.from("FBB1");
const KEY_BYTES = 32;
const IV_BYTES = 12;
const TAG_BYTES = 16;
const HEADER_BYTES = FORMAT_MARK.length + IV_BYTES + TAG_BYTES;

export function createBackupKey(): string {
  return randomBytes(KEY_BYTES).toString("base64");
}

export function readBackupKey(encodedKey: string): Buffer {
  const key = Buffer.from(encodedKey, "base64");

  if (key.length !== KEY_BYTES) {
    throw new Error("BACKUP_KEY is not valid. Create one with `pnpm backup:key`.");
  }

  return key;
}

/** The name is locked in as well, so one backup cannot be passed off as another. */
export function encryptBackup(content: Buffer, name: string, key: Buffer): Buffer {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv).setAAD(Buffer.from(name));
  const encrypted = Buffer.concat([cipher.update(content), cipher.final()]);

  return Buffer.concat([FORMAT_MARK, iv, cipher.getAuthTag(), encrypted]);
}

export function decryptBackup(stored: Buffer, name: string, key: Buffer): Buffer {
  const mark = stored.subarray(0, FORMAT_MARK.length);

  if (stored.length < HEADER_BYTES || !mark.equals(FORMAT_MARK)) {
    throw new Error(`${name} is not a First Bell backup.`);
  }

  const iv = stored.subarray(FORMAT_MARK.length, FORMAT_MARK.length + IV_BYTES);
  const tag = stored.subarray(FORMAT_MARK.length + IV_BYTES, HEADER_BYTES);
  const decipher = createDecipheriv(ALGORITHM, key, iv, { authTagLength: TAG_BYTES })
    .setAAD(Buffer.from(name))
    .setAuthTag(tag);

  try {
    return Buffer.concat([
      decipher.update(stored.subarray(HEADER_BYTES)),
      decipher.final(),
    ]);
  } catch {
    throw new Error(`${name} could not be opened. The key is wrong or the file is damaged.`);
  }
}
