import { NextResponse } from "next/server";
import { getAdminAttendanceStudents } from "@/features/attendance/admin-queries";
import { getCurrentUser } from "@/lib/auth";

export async function GET(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const month = new URL(request.url).searchParams.get("month") ?? undefined;
  const students = await getAdminAttendanceStudents(month);

  return NextResponse.json(students);
}
