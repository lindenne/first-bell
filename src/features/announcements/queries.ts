import { desc, inArray } from "drizzle-orm";
import { db } from "@/db";
import { schoolAnnouncements } from "@/db/schema";
import { getStudentActiveGradeLevel } from "@/lib/access";
import type { AuthenticatedUser } from "@/lib/auth";
import type { AnnouncementAudience, SchoolAnnouncementItem } from "./types";

function mapAnnouncementRecord(record: {
  id: string;
  audience: AnnouncementAudience;
  title: string;
  content: string;
  isPinned: boolean;
  createdAt: Date;
  updatedAt: Date;
  author: { fullName: string };
  attachments: Array<{
    id: string;
    fileName: string;
    mimeType: string;
    fileSize: number;
  }>;
}): SchoolAnnouncementItem {
  return {
    id: record.id,
    audience: record.audience,
    title: record.title,
    content: record.content,
    isPinned: record.isPinned,
    authorName: record.author.fullName,
    attachments: record.attachments.map((fileRecord) => ({
      id: fileRecord.id,
      fileName: fileRecord.fileName,
      mimeType: fileRecord.mimeType,
      fileSize: fileRecord.fileSize,
    })),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export async function getAdminSchoolAnnouncements(): Promise<
  SchoolAnnouncementItem[]
> {
  const rows = await db.query.schoolAnnouncements.findMany({
    orderBy: [
      desc(schoolAnnouncements.isPinned),
      desc(schoolAnnouncements.createdAt),
    ],
    with: {
      author: true,
      attachments: true,
    },
  });

  return rows.map(mapAnnouncementRecord);
}

export async function getVisibleSchoolAnnouncementsForUser(
  user: AuthenticatedUser,
): Promise<SchoolAnnouncementItem[]> {
  if (user.role === "admin") {
    return getAdminSchoolAnnouncements();
  }

  let allowedAudiences: AnnouncementAudience[];

  if (user.role === "teacher") {
    allowedAudiences = ["all", "teachers"];
  } else {
    allowedAudiences = ["all", "students"];
    const activeGrade = await getStudentActiveGradeLevel(user.id);
    if (activeGrade === 7) {
      allowedAudiences.push("grade_7");
    } else if (activeGrade === 8) {
      allowedAudiences.push("grade_8");
    } else if (activeGrade === 9) {
      allowedAudiences.push("grade_9");
    }
  }

  const rows = await db.query.schoolAnnouncements.findMany({
    where: inArray(schoolAnnouncements.audience, allowedAudiences),
    orderBy: [
      desc(schoolAnnouncements.isPinned),
      desc(schoolAnnouncements.createdAt),
    ],
    with: {
      author: true,
      attachments: true,
    },
  });

  return rows.map(mapAnnouncementRecord);
}
