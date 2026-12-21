import "dotenv/config";
import { eq, inArray } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db, postgresPool } from "@/db";
import { attachments, schoolAnnouncements, users } from "@/db/schema";
import { getVisibleSchoolAnnouncementsForUser } from "@/features/announcements/queries";
import { canUserAccessAttachment } from "@/lib/access";
import type { AuthenticatedUser } from "@/lib/auth";

describe("School-wide announcement audience targeting and attachment isolation", () => {
  afterAll(async () => {
    await postgresPool.end();
  });

  it("filters announcements by role and grade level and protects circular attachments", async () => {
    const [adminRecord, teacherRecord, studentRecord] = await Promise.all([
      db.query.users.findFirst({ where: eq(users.username, "admin") }),
      db.query.users.findFirst({ where: eq(users.username, "guru.hendra") }),
      db.query.users.findFirst({ where: eq(users.username, "260714") }),
    ]);

    expect(adminRecord).toBeDefined();
    expect(teacherRecord).toBeDefined();
    expect(studentRecord).toBeDefined();

    const toAuthUser = (
      record: NonNullable<typeof adminRecord>,
    ): AuthenticatedUser => ({
      id: record.id,
      username: record.username,
      fullName: record.fullName,
      role: record.role,
      isCounselor: record.isCounselor,
    });

    const adminUser = toAuthUser(adminRecord!);
    const teacherUser = toAuthUser(teacherRecord!);
    const student7AUser = toAuthUser(studentRecord!);

    const uniqueTag = `ann-${Date.now()}`;

    const insertedAnnouncements = await db
      .insert(schoolAnnouncements)
      .values([
        {
          authorId: adminUser.id,
          audience: "all",
          title: `All notice ${uniqueTag}`,
          content: "Visible to everyone in school.",
          isPinned: true,
        },
        {
          authorId: adminUser.id,
          audience: "teachers",
          title: `Teachers notice ${uniqueTag}`,
          content: "Visible only to teachers and admin.",
          isPinned: false,
        },
        {
          authorId: adminUser.id,
          audience: "grade_7",
          title: `Grade 7 notice ${uniqueTag}`,
          content: "Visible to Grade 7 students.",
          isPinned: false,
        },
        {
          authorId: adminUser.id,
          audience: "grade_8",
          title: `Grade 8 notice ${uniqueTag}`,
          content: "Hidden from Grade 7 students.",
          isPinned: false,
        },
      ])
      .returning();

    const teachersAnnouncement = insertedAnnouncements.find(
      (item) => item.audience === "teachers",
    )!;
    const grade7Announcement = insertedAnnouncements.find(
      (item) => item.audience === "grade_7",
    )!;

    const insertedAttachments = await db
      .insert(attachments)
      .values([
        {
          announcementId: teachersAnnouncement.id,
          uploadedBy: adminUser.id,
          fileName: "teacher-memo.pdf",
          storageKey: "test-teacher-memo-nonexistent.pdf",
          mimeType: "application/pdf",
          fileSize: 2048,
        },
        {
          announcementId: grade7Announcement.id,
          uploadedBy: adminUser.id,
          fileName: "grade7-schedule.pdf",
          storageKey: "test-grade7-schedule-nonexistent.pdf",
          mimeType: "application/pdf",
          fileSize: 2048,
        },
      ])
      .returning();

    const teacherFile = insertedAttachments.find(
      (item) => item.announcementId === teachersAnnouncement.id,
    )!;
    const grade7File = insertedAttachments.find(
      (item) => item.announcementId === grade7Announcement.id,
    )!;

    try {
      const studentVisible =
        await getVisibleSchoolAnnouncementsForUser(student7AUser);
      const teacherVisible =
        await getVisibleSchoolAnnouncementsForUser(teacherUser);

      const studentTitles = studentVisible
        .filter((item) => item.title.includes(uniqueTag))
        .map((item) => item.audience);
      const teacherTitles = teacherVisible
        .filter((item) => item.title.includes(uniqueTag))
        .map((item) => item.audience);

      // Grade 7 student sees all and grade_7 notices, never teachers or grade_8.
      expect(studentTitles).toContain("all");
      expect(studentTitles).toContain("grade_7");
      expect(studentTitles).not.toContain("teachers");
      expect(studentTitles).not.toContain("grade_8");

      // Teacher sees all and teachers notices, never student grade notices.
      expect(teacherTitles).toContain("all");
      expect(teacherTitles).toContain("teachers");
      expect(teacherTitles).not.toContain("grade_7");
      expect(teacherTitles).not.toContain("grade_8");

      // Attachment access must enforce the exact same audience boundary.
      expect(
        (await canUserAccessAttachment(teacherUser, teacherFile.id)).allowed,
      ).toBe(true);
      expect(
        (await canUserAccessAttachment(student7AUser, teacherFile.id)).allowed,
      ).toBe(false);
      expect(
        (await canUserAccessAttachment(student7AUser, grade7File.id)).allowed,
      ).toBe(true);
      expect(
        (await canUserAccessAttachment(teacherUser, grade7File.id)).allowed,
      ).toBe(false);
    } finally {
      await db.delete(attachments).where(
        inArray(
          attachments.id,
          insertedAttachments.map((item) => item.id),
        ),
      );
      await db.delete(schoolAnnouncements).where(
        inArray(
          schoolAnnouncements.id,
          insertedAnnouncements.map((item) => item.id),
        ),
      );
    }
  });
});
