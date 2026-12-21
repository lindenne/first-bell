import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { schoolProfiles } from "@/db/schema";
import { SCHOOL_PROFILE_SINGLETON_ID } from "@/features/school/types";
import { readStoredFile } from "@/lib/storage";

const ALLOWED_LOGO_MIMES = new Set(["image/png", "image/jpeg", "image/webp"]);

export async function GET() {
  const profileRow = await db.query.schoolProfiles.findFirst({
    where: eq(schoolProfiles.id, SCHOOL_PROFILE_SINGLETON_ID),
  });

  if (
    !profileRow?.logoStorageKey ||
    !profileRow.logoMimeType ||
    !ALLOWED_LOGO_MIMES.has(profileRow.logoMimeType)
  ) {
    return NextResponse.json({ error: "Logo not found." }, { status: 404 });
  }

  const fileBuffer = await readStoredFile(profileRow.logoStorageKey);
  if (!fileBuffer) {
    return NextResponse.json({ error: "Logo file missing." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(fileBuffer), {
    status: 200,
    headers: {
      "Content-Type": profileRow.logoMimeType,
      "Content-Length": String(fileBuffer.length),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=300",
    },
  });
}
