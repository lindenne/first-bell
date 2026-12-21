import { NextResponse } from "next/server";
import { getCommentsForTarget } from "@/features/comments/queries";
import { getCurrentUser } from "@/lib/auth";

export async function GET(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const requestUrl = new URL(request.url);
  const postId = requestUrl.searchParams.get("postId");
  const assignmentId = requestUrl.searchParams.get("assignmentId");

  if (Boolean(postId) === Boolean(assignmentId)) {
    return NextResponse.json(
      { error: "Provide either postId or assignmentId." },
      { status: 400 },
    );
  }

  const comments = await getCommentsForTarget(
    currentUser,
    postId ? { postId } : { assignmentId: assignmentId! },
  );

  if (!comments) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ comments });
}
