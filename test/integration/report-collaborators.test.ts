import "dotenv/config";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db, postgresPool } from "@/db";
import { bullyingReports, reportCollaborators, users } from "@/db/schema";
import { getStaffReportList } from "@/features/reports/queries";
import { canTeacherAccessReport } from "@/lib/access";
import type { AuthenticatedUser } from "@/lib/auth";
import { hashTrackingCode } from "@/lib/report-code";

function toAuthUser(record: {
  id: string;
  username: string;
  fullName: string;
  role: "admin" | "teacher" | "student";
  isCounselor: boolean;
}): AuthenticatedUser {
  return {
    id: record.id,
    username: record.username,
    fullName: record.fullName,
    role: record.role,
    isCounselor: record.isCounselor,
  };
}

describe("PostgreSQL 17 report collaborator access isolation", () => {
  afterAll(async () => {
    await postgresPool.end();
  });

  it("grants access only to explicitly added teacher collaborators while blocking others", async () => {
    const [counselorUser, dianaUser, agusUser, adminUser] = await Promise.all([
      db.query.users.findFirst({ where: eq(users.username, "guru.bk") }),
      db.query.users.findFirst({ where: eq(users.username, "guru.diana") }),
      db.query.users.findFirst({ where: eq(users.username, "guru.agus") }),
      db.query.users.findFirst({ where: eq(users.username, "admin") }),
    ]);

    expect(counselorUser).toBeDefined();
    expect(dianaUser).toBeDefined();
    expect(agusUser).toBeDefined();
    expect(adminUser).toBeDefined();

    let createdReportId: string | null = null;

    try {
      const [createdReport] = await db
        .insert(bullyingReports)
        .values({
          trackingCodeHash: hashTrackingCode("SAFE-COLLAB-TEST"),
          category: "verbal",
          location: "Canteen hallway",
          description: "Confidential collaborator isolation test report.",
          routedToCounselor: true,
        })
        .returning({ id: bullyingReports.id });

      createdReportId = createdReport.id;

      // Before adding Ms. Diana, only Guru BK can access the report.
      expect(
        await canTeacherAccessReport(toAuthUser(counselorUser!), createdReport.id),
      ).toBe(true);
      expect(
        await canTeacherAccessReport(toAuthUser(dianaUser!), createdReport.id),
      ).toBe(false);
      expect(
        await canTeacherAccessReport(toAuthUser(agusUser!), createdReport.id),
      ).toBe(false);
      expect(
        await canTeacherAccessReport(toAuthUser(adminUser!), createdReport.id),
      ).toBe(false);

      await db.insert(reportCollaborators).values({
        reportId: createdReport.id,
        teacherId: dianaUser!.id,
        addedBy: counselorUser!.id,
      });

      // After adding Ms. Diana, she gains access while uninvolved teachers and admin stay blocked.
      expect(
        await canTeacherAccessReport(toAuthUser(dianaUser!), createdReport.id),
      ).toBe(true);
      expect(
        await canTeacherAccessReport(toAuthUser(agusUser!), createdReport.id),
      ).toBe(false);
      expect(
        await canTeacherAccessReport(toAuthUser(adminUser!), createdReport.id),
      ).toBe(false);

      const dianaList = await getStaffReportList(toAuthUser(dianaUser!));
      expect(dianaList.some((item) => item.id === createdReport.id)).toBe(true);
    } finally {
      if (createdReportId) {
        await db
          .delete(bullyingReports)
          .where(eq(bullyingReports.id, createdReportId));
      }
    }
  });
});
