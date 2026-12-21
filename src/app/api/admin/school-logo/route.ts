import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { schoolProfiles } from "@/db/schema";
import {
  DEFAULT_SCHOOL_PROFILE,
  SCHOOL_PROFILE_SINGLETON_ID,
} from "@/features/school/types";
import { getCurrentUser } from "@/lib/auth";
import { detectSafeFileType, saveUploadedFile } from "@/lib/storage";
import { deleteUnusedFiles } from "@/lib/stored-files";

const MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024;
const ALLOWED_LOGO_MIMES = new Set(["image/png", "image/jpeg", "image/webp"]);

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData().catch(() => null);
  const logoEntry = formData?.get("logo");

  if (!(logoEntry instanceof File) || logoEntry.size === 0) {
    return NextResponse.json(
      { error: "Select a PNG, JPG, or WebP logo file." },
      { status: 400 },
    );
  }

  if (logoEntry.size > MAX_LOGO_SIZE_BYTES) {
    return NextResponse.json(
      { error: "Logo file must be 2 MB or smaller." },
      { status: 400 },
    );
  }

  const buffer = Buffer.from(await logoEntry.arrayBuffer());
  const verifiedType = detectSafeFileType(buffer, logoEntry.name);

  if (!verifiedType || !ALLOWED_LOGO_MIMES.has(verifiedType.mimeType)) {
    return NextResponse.json(
      { error: "Logo must be a valid PNG, JPG, or WebP image." },
      { status: 400 },
    );
  }

  const savedFile = await saveUploadedFile(buffer, logoEntry.name);
  if (!savedFile) {
    return NextResponse.json(
      { error: "Failed to store logo file." },
      { status: 500 },
    );
  }

  const previousProfile = await db.query.schoolProfiles.findFirst({
    where: eq(schoolProfiles.id, SCHOOL_PROFILE_SINGLETON_ID),
    columns: { logoStorageKey: true },
  });
  const updatedAt = new Date();

  await db
    .insert(schoolProfiles)
    .values({
      id: SCHOOL_PROFILE_SINGLETON_ID,
      schoolName: DEFAULT_SCHOOL_PROFILE.schoolName,
      shortName: DEFAULT_SCHOOL_PROFILE.shortName,
      logoStorageKey: savedFile.storageKey,
      logoMimeType: savedFile.mimeType,
      updatedAt,
    })
    .onConflictDoUpdate({
      target: schoolProfiles.id,
      set: {
        logoStorageKey: savedFile.storageKey,
        logoMimeType: savedFile.mimeType,
        updatedAt,
      },
    });

  if (previousProfile?.logoStorageKey) {
    await deleteUnusedFiles([previousProfile.logoStorageKey]);
  }

  revalidatePath("/", "layout");

  return NextResponse.json({
    ok: true,
    logoUrl: `/api/school-logo?v=${updatedAt.getTime()}`,
  });
}
