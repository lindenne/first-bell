import { NextResponse } from "next/server";
import { getTeacherClassAttendance } from "@/features/attendance/queries";
import { getCurrentUser } from "@/lib/auth";

export async function GET(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== "teacher") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const classSubjectId = searchParams.get("classSubjectId") ?? "";
  const month = searchParams.get("month") ?? undefined;

  const attendance = await getTeacherClassAttendance(
    currentUser.id,
    classSubjectId,
    month,
  );

  if (!attendance) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(attendance);
}
