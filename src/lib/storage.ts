import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { removePhotoDetails } from "./photo-details";

export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024;

interface VerifiedFileType {
  mimeType: string;
  extension: string;
}

const OFFICE_MIME_BY_EXTENSION: Record<string, VerifiedFileType> = {
  ".docx": {
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    extension: ".docx",
  },
  ".pptx": {
    mimeType:
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    extension: ".pptx",
  },
};

export function detectSafeFileType(
  buffer: Buffer,
  fileName: string,
): VerifiedFileType | null {
  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_SIZE_BYTES) {
    return null;
  }

  // Verify leading magic bytes rather than trusting browser reported MIME headers.
  if (
    buffer.length >= 5 &&
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    return { mimeType: "application/pdf", extension: ".pdf" };
  }

  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { mimeType: "image/jpeg", extension: ".jpg" };
  }

  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mimeType: "image/png", extension: ".png" };
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mimeType: "image/webp", extension: ".webp" };
  }

  if (
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04
  ) {
    const extension = path.extname(fileName).toLowerCase();
    if (OFFICE_MIME_BY_EXTENSION[extension]) {
      return OFFICE_MIME_BY_EXTENSION[extension];
    }
  }

  return null;
}

const INLINE_SAFE_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function canServeInlinePreview(mimeType: string): boolean {
  return INLINE_SAFE_MIME_TYPES.has(mimeType);
}

export function sanitizeDownloadFileName(rawName: string): string {
  const baseName = path.basename(rawName);
  const cleaned = baseName
    .replace(/[^\w.\- ()]/g, "_")
    .replace(/\s+/g, " ")
    .trim();

  return cleaned.length > 0 ? cleaned.slice(0, 120) : "attachment";
}

/** Gives report evidence a plain name, because the original can hold the student's name. */
export function getAnonymousFileName(
  storageKey: string,
  fileNumber: number,
): string {
  const extension = path.extname(storageKey);
  const kind = extension === ".pdf" ? "file" : "photo";

  return `${kind}-${fileNumber}${extension}`;
}

function getUploadRootDirectory(): string {
  const configuredDir = process.env.UPLOAD_DIR ?? "./uploads";

  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), configuredDir);
}

export function resolveSafeStoragePath(storageKey: string): string | null {
  if (!storageKey || storageKey.includes("\0")) {
    return null;
  }

  const uploadRoot = getUploadRootDirectory();
  const resolvedPath = path.resolve(/*turbopackIgnore: true*/ uploadRoot, storageKey);
  const relativePath = path.relative(uploadRoot, resolvedPath);

  // Reject any path that escapes the configured upload directory.
  if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
    return null;
  }

  return resolvedPath;
}

export async function saveUploadedFile(
  buffer: Buffer,
  originalName: string,
): Promise<{
  storageKey: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
} | null> {
  const verifiedType = detectSafeFileType(buffer, originalName);
  if (!verifiedType) {
    return null;
  }

  const storedBuffer = verifiedType.mimeType.startsWith("image/")
    ? await removePhotoDetails(buffer)
    : buffer;

  if (!storedBuffer) {
    return null;
  }

  const uploadRoot = getUploadRootDirectory();
  await mkdir(uploadRoot, { recursive: true });

  const storageKey = `${randomUUID()}${verifiedType.extension}`;
  const destinationPath = resolveSafeStoragePath(storageKey);

  if (!destinationPath) {
    return null;
  }

  await writeFile(destinationPath, storedBuffer);

  return {
    storageKey,
    fileName: sanitizeDownloadFileName(originalName),
    mimeType: verifiedType.mimeType,
    fileSize: storedBuffer.length,
  };
}

export async function readStoredFile(
  storageKey: string,
): Promise<Buffer | null> {
  const targetPath = resolveSafeStoragePath(storageKey);
  if (!targetPath) {
    return null;
  }

  try {
    return await readFile(/*turbopackIgnore: true*/ targetPath);
  } catch {
    return null;
  }
}

export async function removeStoredFile(storageKey: string): Promise<void> {
  const targetPath = resolveSafeStoragePath(storageKey);
  if (!targetPath) {
    return;
  }

  try {
    await rm(/*turbopackIgnore: true*/ targetPath, { force: true });
  } catch (error) {
    // The content is already deleted for the user, so a leftover file must not show as a failure.
    console.error("Could not remove a stored file", error);
  }
}
