import { describe, expect, it } from "vitest";
import {
  canServeInlinePreview,
  detectSafeFileType,
  MAX_UPLOAD_SIZE_BYTES,
  resolveSafeStoragePath,
  sanitizeDownloadFileName,
} from "@/lib/storage";

describe("file upload and download security", () => {
  it("accepts real PDF, JPEG, and PNG magic bytes", () => {
    const pdfBuffer = Buffer.from("%PDF-1.7\n1 0 obj", "ascii");
    const jpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const pngBuffer = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00,
    ]);

    expect(detectSafeFileType(pdfBuffer, "notes.pdf")?.mimeType).toBe(
      "application/pdf",
    );
    expect(detectSafeFileType(jpegBuffer, "homework.jpg")?.mimeType).toBe(
      "image/jpeg",
    );
    expect(detectSafeFileType(pngBuffer, "diagram.png")?.mimeType).toBe(
      "image/png",
    );
  });

  it("rejects spoofed HTML or script files disguised as PDF or PNG", () => {
    const spoofedScript = Buffer.from("<script>alert('xss')</script>", "utf8");
    const executableBytes = Buffer.from([0x7f, 0x45, 0x4c, 0x46, 0x02]);

    expect(detectSafeFileType(spoofedScript, "notes.pdf")).toBeNull();
    expect(detectSafeFileType(spoofedScript, "photo.png")).toBeNull();
    expect(detectSafeFileType(executableBytes, "payload.pdf")).toBeNull();
  });

  it("rejects empty files and files over the max upload size", () => {
    expect(detectSafeFileType(Buffer.alloc(0), "empty.pdf")).toBeNull();
    const oversized = Buffer.alloc(MAX_UPLOAD_SIZE_BYTES + 1);
    oversized.write("%PDF-", 0, "ascii");
    expect(detectSafeFileType(oversized, "huge.pdf")).toBeNull();
  });

  it("blocks path traversal and sanitizes download filenames", () => {
    expect(resolveSafeStoragePath("../../etc/passwd")).toBeNull();
    expect(resolveSafeStoragePath("/etc/passwd")).toBeNull();
    expect(resolveSafeStoragePath("nested/../../../secret.txt")).toBeNull();
    expect(resolveSafeStoragePath("valid-file-id.pdf")).not.toBeNull();

    const cleanedName = sanitizeDownloadFileName(
      '../../evil"\r\nX-Injected: yes.pdf',
    );
    expect(cleanedName).not.toContain("..");
    expect(cleanedName).not.toContain("\r");
    expect(cleanedName).not.toContain("\n");
    expect(cleanedName).not.toContain('"');
  });

  it("allows inline previews only for safe verified image and PDF MIME types", () => {
    expect(canServeInlinePreview("application/pdf")).toBe(true);
    expect(canServeInlinePreview("image/jpeg")).toBe(true);
    expect(canServeInlinePreview("image/png")).toBe(true);
    expect(canServeInlinePreview("image/webp")).toBe(true);

    expect(canServeInlinePreview("text/html")).toBe(false);
    expect(canServeInlinePreview("image/svg+xml")).toBe(false);
    expect(canServeInlinePreview("application/javascript")).toBe(false);
  });
});
