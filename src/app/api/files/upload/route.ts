import { NextResponse } from "next/server";
import { db } from "@/db";
import { attachments } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { uploadRateLimiter } from "@/lib/rate-limit";
import { MAX_UPLOAD_SIZE_BYTES, saveUploadedFile } from "@/lib/storage";

const FORM_OVERHEAD_BYTES = 64 * 1024;

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limitState = uploadRateLimiter.checkBlocked(currentUser.id);
  if (limitState.isBlocked) {
    return NextResponse.json(
      {
        error: `Too many uploads. Please wait ${limitState.retryAfterSeconds} seconds.`,
      },
      { status: 429 },
    );
  }

  uploadRateLimiter.recordFailure(currentUser.id);

  // Turn away huge requests before the whole body is read into memory.
  const requestSize = Number(request.headers.get("content-length"));
  if (requestSize > MAX_UPLOAD_SIZE_BYTES + FORM_OVERHEAD_BYTES) {
    return NextResponse.json(
      { error: "File must be between 1 byte and 10 MB" },
      { status: 413 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const uploadedEntry = formData.get("file");
  if (!(uploadedEntry instanceof File)) {
    return NextResponse.json({ error: "File is required" }, { status: 400 });
  }

  if (uploadedEntry.size === 0 || uploadedEntry.size > MAX_UPLOAD_SIZE_BYTES) {
    return NextResponse.json(
      { error: "File must be between 1 byte and 10 MB" },
      { status: 400 },
    );
  }

  const arrayBuffer = await uploadedEntry.arrayBuffer();
  const fileBuffer = Buffer.from(arrayBuffer);
  const storedFile = await saveUploadedFile(fileBuffer, uploadedEntry.name);

  if (!storedFile) {
    return NextResponse.json(
      {
        error:
          "Unsupported or invalid file content. Allowed: PDF, JPG, PNG, WEBP, DOCX, PPTX.",
      },
      { status: 400 },
    );
  }

  const [createdAttachment] = await db
    .insert(attachments)
    .values({
      fileName: storedFile.fileName,
      storageKey: storedFile.storageKey,
      mimeType: storedFile.mimeType,
      fileSize: storedFile.fileSize,
      uploadedBy: currentUser.id,
    })
    .returning();

  return NextResponse.json({
    id: createdAttachment.id,
    fileName: createdAttachment.fileName,
    mimeType: createdAttachment.mimeType,
    fileSize: createdAttachment.fileSize,
  });
}
