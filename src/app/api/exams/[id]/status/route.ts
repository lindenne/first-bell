import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { examAttempts } from "@/db/schema";
import { isValidUuid } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: examId } = await context.params;
  if (!isValidUuid(examId)) {
    return NextResponse.json({ error: "Invalid exam ID." }, { status: 400 });
  }

  const attempt = await db.query.examAttempts.findFirst({
    where: and(
      eq(examAttempts.examId, examId),
      eq(examAttempts.studentId, currentUser.id),
    ),
    columns: {
      isLocked: true,
      submittedAt: true,
      violationCount: true,
    },
  });

  if (!attempt) {
    return NextResponse.json({
      isLocked: false,
      submitted: false,
      violationCount: 0,
    });
  }

  return NextResponse.json({
    isLocked: attempt.isLocked,
    submitted: Boolean(attempt.submittedAt),
    violationCount: attempt.violationCount,
  });
}
