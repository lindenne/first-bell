import { and, count, countDistinct, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  academicYears,
  classes,
  classStudents,
  schoolAnnouncements,
  users,
} from "@/db/schema";
import { getStudentActiveGradeLevel } from "@/lib/access";
import type { AuthenticatedUser } from "@/lib/auth";
import type {
  AnnouncementAudience,
  AudienceSizes,
  SchoolAnnouncementItem,
} from "./types";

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

export async function getAudienceSizes(): Promise<AudienceSizes> {
  const [roleRows, gradeRows] = await Promise.all([
    db
      .select({ role: users.role, memberCount: count() })
      .from(users)
      .where(eq(users.isActive, true))
      .groupBy(users.role),
    db
      .select({
        gradeLevel: classes.gradeLevel,
        memberCount: countDistinct(classStudents.studentId),
      })
      .from(classStudents)
      .innerJoin(classes, eq(classes.id, classStudents.classId))
      .innerJoin(academicYears, eq(academicYears.id, classes.academicYearId))
      .innerJoin(users, eq(users.id, classStudents.studentId))
      .where(and(eq(academicYears.isActive, true), eq(users.isActive, true)))
      .groupBy(classes.gradeLevel),
  ]);

  function countRole(role: "student" | "teacher"): number {
    return roleRows.find((row) => row.role === role)?.memberCount ?? 0;
  }

  function countGrade(gradeLevel: number): number {
    return (
      gradeRows.find((row) => row.gradeLevel === gradeLevel)?.memberCount ?? 0
    );
  }

  return {
    all: countRole("student") + countRole("teacher"),
    students: countRole("student"),
    teachers: countRole("teacher"),
    grade_7: countGrade(7),
    grade_8: countGrade(8),
    grade_9: countGrade(9),
  };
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
