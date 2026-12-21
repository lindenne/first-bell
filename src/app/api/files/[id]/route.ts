import { NextResponse } from "next/server";
import { canUserAccessAttachment } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import {
  canServeInlinePreview,
  readStoredFile,
  sanitizeDownloadFileName,
} from "@/lib/storage";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const requestUrl = new URL(request.url);
  const reportCode = requestUrl.searchParams.get("reportCode");
  const accessResult = await canUserAccessAttachment(
    currentUser,
    id,
    reportCode,
  );

  if (!accessResult.allowed || !accessResult.record) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const fileBuffer = await readStoredFile(accessResult.record.storageKey);
  if (!fileBuffer) {
    return NextResponse.json(
      { error: "Stored file missing on disk" },
      { status: 404 },
    );
  }

  const wantsInline = requestUrl.searchParams.get("inline") === "1";
  const allowInline =
    wantsInline && canServeInlinePreview(accessResult.record.mimeType);
  const dispositionType = allowInline ? "inline" : "attachment";
  const safeName = sanitizeDownloadFileName(accessResult.record.fileName);

  // Restrict inline rendering to magic byte verified images and PDFs with strict headers.
  return new NextResponse(new Uint8Array(fileBuffer), {
    status: 200,
    headers: {
      "Content-Type": accessResult.record.mimeType,
      "Content-Length": String(fileBuffer.length),
      "Content-Disposition": `${dispositionType}; filename="${safeName}"`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'",
      "Cache-Control": "private, no-store",
    },
  });
}
