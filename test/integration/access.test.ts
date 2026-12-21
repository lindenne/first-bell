import "dotenv/config";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db, postgresPool } from "@/db";
import {
  assignments,
  attachments,
  bullyingReports,
  classes,
  classSubjects,
  posts,
  sessions,
  users,
} from "@/db/schema";
import { getStaffReportDetail } from "@/features/reports/queries";
import { getStudentSubjectDetail } from "@/features/student/queries";
import { getTeacherClassDetail } from "@/features/teacher/queries";
import {
  canStudentAccessClassSubject,
  canTeacherAccessReport,
  canTeacherManageAssignment,
  canTeacherManageClassSubject,
  canTeacherManagePost,
  canUserAccessAttachment,
  isValidUuid,
} from "@/lib/access";
import {
  getUserBySessionToken,
  hashSessionToken,
  type AuthenticatedUser,
} from "@/lib/auth";
import { generateTrackingCode, hashTrackingCode } from "@/lib/report-code";

describe("PostgreSQL 17 authorization and IDOR protection", () => {
  afterAll(async () => {
    await postgresPool.end();
  });

  it("rejects malformed UUIDs safely without throwing database errors", async () => {
    expect(isValidUuid("not-a-uuid")).toBe(false);
    expect(
      await canStudentAccessClassSubject("not-a-uuid", "also-bad"),
    ).toBe(false);
    expect(
      await getStudentSubjectDetail(
        "550e8400-e29b-41d4-a716-446655440000",
        "invalid-id",
      ),
    ).toBeNull();
  });

  it("prevents a 7A student from accessing 7B class subjects", async () => {
    const studentBima = await db.query.users.findFirst({
      where: eq(users.username, "260714"),
    });
    const class7A = await db.query.classes.findFirst({
      where: eq(classes.name, "7A"),
    });
    const class7B = await db.query.classes.findFirst({
      where: eq(classes.name, "7B"),
    });

    expect(studentBima).toBeDefined();
    expect(class7A).toBeDefined();
    expect(class7B).toBeDefined();

    const pairIn7A = await db.query.classSubjects.findFirst({
      where: eq(classSubjects.classId, class7A!.id),
    });
    const pairIn7B = await db.query.classSubjects.findFirst({
      where: eq(classSubjects.classId, class7B!.id),
    });

    expect(pairIn7A).toBeDefined();
    expect(pairIn7B).toBeDefined();

    expect(
      await canStudentAccessClassSubject(studentBima!.id, pairIn7A!.id),
    ).toBe(true);
    expect(
      await canStudentAccessClassSubject(studentBima!.id, pairIn7B!.id),
    ).toBe(false);
    expect(
      await getStudentSubjectDetail(studentBima!.id, pairIn7B!.id),
    ).toBeNull();
  });

  it("prevents a teacher from accessing or editing another teacher's class subject", async () => {
    const teacherHendra = await db.query.users.findFirst({
      where: eq(users.username, "guru.hendra"),
    });
    const teacherSari = await db.query.users.findFirst({
      where: eq(users.username, "guru.sari"),
    });

    expect(teacherHendra).toBeDefined();
    expect(teacherSari).toBeDefined();

    const sariClassSubject = await db.query.classSubjects.findFirst({
      where: eq(classSubjects.teacherId, teacherSari!.id),
    });
    const hendraPost = await db.query.posts.findFirst({
      where: eq(posts.authorId, teacherHendra!.id),
    });
    const hendraAssignment = await db.query.assignments.findFirst({
      where: eq(assignments.authorId, teacherHendra!.id),
    });

    expect(sariClassSubject).toBeDefined();
    expect(hendraPost).toBeDefined();
    expect(hendraAssignment).toBeDefined();

    expect(
      await canTeacherManageClassSubject(
        teacherHendra!.id,
        sariClassSubject!.id,
      ),
    ).toBe(false);
    expect(
      await getTeacherClassDetail(teacherHendra!.id, sariClassSubject!.id),
    ).toBeNull();
    expect(
      await canTeacherManagePost(teacherSari!.id, hendraPost!.id),
    ).toBe(false);
    expect(
      await canTeacherManageAssignment(teacherSari!.id, hendraAssignment!.id),
    ).toBe(false);
    expect(
      await canTeacherManageAssignment(teacherHendra!.id, hendraAssignment!.id),
    ).toBe(true);
  });

  it("validates hashed session tokens and rejects expired tokens", async () => {
    const adminUser = await db.query.users.findFirst({
      where: eq(users.username, "admin"),
    });
    expect(adminUser).toBeDefined();

    const activeToken = "test-active-session-token-value";
    const expiredToken = "test-expired-session-token-value";
    const activeHash = hashSessionToken(activeToken);
    const expiredHash = hashSessionToken(expiredToken);

    await db.insert(sessions).values([
      {
        id: activeHash,
        userId: adminUser!.id,
        expiresAt: new Date(Date.now() + 60_000),
      },
      {
        id: expiredHash,
        userId: adminUser!.id,
        expiresAt: new Date(Date.now() - 60_000),
      },
    ]);

    try {
      const resolvedActive = await getUserBySessionToken(activeToken);
      const resolvedExpired = await getUserBySessionToken(expiredToken);
      const resolvedRawHash = await getUserBySessionToken(activeHash);

      expect(resolvedActive?.username).toBe("admin");
      expect(resolvedExpired).toBeNull();
      // Passing the stored digest directly as a cookie token must fail authentication.
      expect(resolvedRawHash).toBeNull();
    } finally {
      await db.delete(sessions).where(eq(sessions.id, activeHash));
      await db.delete(sessions).where(eq(sessions.id, expiredHash));
    }
  });

  it("isolates anonymous bullying reports to Guru BK or the chosen trusted teacher and blocks Admin", async () => {
    const [adminRecord, counselorRecord, sariRecord, hendraRecord, studentRecord] =
      await Promise.all([
        db.query.users.findFirst({ where: eq(users.username, "admin") }),
        db.query.users.findFirst({ where: eq(users.username, "guru.bk") }),
        db.query.users.findFirst({ where: eq(users.username, "guru.sari") }),
        db.query.users.findFirst({ where: eq(users.username, "guru.hendra") }),
        db.query.users.findFirst({ where: eq(users.username, "260714") }),
      ]);

    expect(adminRecord).toBeDefined();
    expect(counselorRecord?.isCounselor).toBe(true);
    expect(sariRecord?.isCounselor).toBe(false);
    expect(hendraRecord?.isCounselor).toBe(false);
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
    const counselorUser = toAuthUser(counselorRecord!);
    const sariUser = toAuthUser(sariRecord!);
    const hendraUser = toAuthUser(hendraRecord!);
    const studentUser = toAuthUser(studentRecord!);

    const counselorCode = generateTrackingCode();
    const trustedCode = generateTrackingCode();

    const [counselorReport] = await db
      .insert(bullyingReports)
      .values({
        trackingCodeHash: hashTrackingCode(counselorCode),
        category: "verbal",
        location: "School courtyard",
        description:
          "Repeated name calling happened near the courtyard benches during break.",
        routedToCounselor: true,
        assignedTeacherId: null,
      })
      .returning();

    const [trustedReport] = await db
      .insert(bullyingReports)
      .values({
        trackingCodeHash: hashTrackingCode(trustedCode),
        category: "cyber",
        location: "Class messaging group",
        description:
          "Mean screenshots were shared repeatedly after school in the class group.",
        routedToCounselor: false,
        assignedTeacherId: sariUser.id,
      })
      .returning();

    const [evidenceAttachment] = await db
      .insert(attachments)
      .values({
        reportId: counselorReport.id,
        uploadedBy: null,
        fileName: "evidence.png",
        storageKey: "test-evidence-nonexistent.png",
        mimeType: "image/png",
        fileSize: 1024,
      })
      .returning();

    try {
      // Admin must never view bullying reports or report evidence attachments.
      expect(await canTeacherAccessReport(adminUser, counselorReport.id)).toBe(
        false,
      );
      expect(await getStaffReportDetail(adminUser, counselorReport.id)).toBeNull();
      expect(
        (await canUserAccessAttachment(adminUser, evidenceAttachment.id)).allowed,
      ).toBe(false);

      // Counselor sees counselor reports but not private trusted teacher reports before escalation.
      expect(
        await canTeacherAccessReport(counselorUser, counselorReport.id),
      ).toBe(true);
      expect(
        await canTeacherAccessReport(counselorUser, trustedReport.id),
      ).toBe(false);
      expect(
        (await canUserAccessAttachment(counselorUser, evidenceAttachment.id))
          .allowed,
      ).toBe(true);

      // Trusted teacher sees only reports explicitly assigned to them.
      expect(await canTeacherAccessReport(sariUser, trustedReport.id)).toBe(true);
      expect(await canTeacherAccessReport(sariUser, counselorReport.id)).toBe(
        false,
      );
      expect(await canTeacherAccessReport(hendraUser, trustedReport.id)).toBe(
        false,
      );
      expect(
        (await canUserAccessAttachment(hendraUser, evidenceAttachment.id))
          .allowed,
      ).toBe(false);

      // Students can access evidence only when presenting the matching tracking code.
      expect(
        (await canUserAccessAttachment(studentUser, evidenceAttachment.id))
          .allowed,
      ).toBe(false);
      expect(
        (
          await canUserAccessAttachment(
            studentUser,
            evidenceAttachment.id,
            "SAFE-WRONG-CODE",
          )
        ).allowed,
      ).toBe(false);
      expect(
        (
          await canUserAccessAttachment(
            studentUser,
            evidenceAttachment.id,
            counselorCode,
          )
        ).allowed,
      ).toBe(true);
    } finally {
      await db
        .delete(attachments)
        .where(eq(attachments.id, evidenceAttachment.id));
      await db
        .delete(bullyingReports)
        .where(eq(bullyingReports.id, counselorReport.id));
      await db
        .delete(bullyingReports)
        .where(eq(bullyingReports.id, trustedReport.id));
    }
  });
});
