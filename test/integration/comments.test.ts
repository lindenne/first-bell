import "dotenv/config";
import { and, eq, inArray } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db, postgresPool } from "@/db";
import {
  assignments,
  classComments,
  classes,
  classSubjects,
  posts,
  subjects,
  users,
} from "@/db/schema";
import { getCommentsForTarget } from "@/features/comments/queries";
import type { AuthenticatedUser } from "@/lib/auth";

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

describe("PostgreSQL 17 class comments concurrency and access isolation", () => {
  afterAll(async () => {
    await postgresPool.end();
  });

  it("preserves every simultaneous comment in strictly increasing seq order", async () => {
    const [class7A, mathSubject, bimaUser, alyaUser, dimasUser] =
      await Promise.all([
        db.query.classes.findFirst({ where: eq(classes.name, "7A") }),
        db.query.subjects.findFirst({ where: eq(subjects.code, "MATH") }),
        db.query.users.findFirst({ where: eq(users.username, "260714") }),
        db.query.users.findFirst({ where: eq(users.username, "260701") }),
        db.query.users.findFirst({ where: eq(users.username, "260702") }),
      ]);

    expect(class7A).toBeDefined();
    expect(mathSubject).toBeDefined();
    expect(bimaUser).toBeDefined();
    expect(alyaUser).toBeDefined();
    expect(dimasUser).toBeDefined();

    const math7A = await db.query.classSubjects.findFirst({
      where: and(
        eq(classSubjects.classId, class7A!.id),
        eq(classSubjects.subjectId, mathSubject!.id),
      ),
    });
    expect(math7A).toBeDefined();

    const worksheet = await db.query.assignments.findFirst({
      where: eq(assignments.classSubjectId, math7A!.id),
    });
    expect(worksheet).toBeDefined();

    const createdIds: string[] = [];

    try {
      const authors = [
        bimaUser!.id,
        alyaUser!.id,
        dimasUser!.id,
        bimaUser!.id,
        alyaUser!.id,
      ];

      const insertedBatch = await Promise.all(
        authors.map((authorId, index) =>
          db
            .insert(classComments)
            .values({
              assignmentId: worksheet!.id,
              authorId,
              content: `Concurrent burst message ${index + 1}`,
            })
            .returning({ id: classComments.id, seq: classComments.seq }),
        ),
      );

      for (const rows of insertedBatch) {
        createdIds.push(rows[0].id);
      }

      const loadedComments = await getCommentsForTarget(toAuthUser(bimaUser!), {
        assignmentId: worksheet!.id,
      });

      expect(loadedComments).not.toBeNull();

      const burstComments = loadedComments!.filter((commentItem) =>
        createdIds.includes(commentItem.id),
      );
      expect(burstComments).toHaveLength(5);

      for (let index = 1; index < burstComments.length; index += 1) {
        expect(burstComments[index].seq).toBeGreaterThan(
          burstComments[index - 1].seq,
        );
      }
    } finally {
      if (createdIds.length > 0) {
        await db
          .delete(classComments)
          .where(inArray(classComments.id, createdIds));
      }
    }
  });

  it("enforces class enrollment, teacher ownership, and moderation permissions", async () => {
    const [
      class7A,
      mathSubject,
      bimaUser,
      alyaUser,
      nadiaUser,
      hendraUser,
      sariUser,
    ] = await Promise.all([
      db.query.classes.findFirst({ where: eq(classes.name, "7A") }),
      db.query.subjects.findFirst({ where: eq(subjects.code, "MATH") }),
      db.query.users.findFirst({ where: eq(users.username, "260714") }),
      db.query.users.findFirst({ where: eq(users.username, "260701") }),
      db.query.users.findFirst({ where: eq(users.username, "260703") }),
      db.query.users.findFirst({ where: eq(users.username, "guru.hendra") }),
      db.query.users.findFirst({ where: eq(users.username, "guru.sari") }),
    ]);

    expect(class7A).toBeDefined();
    expect(mathSubject).toBeDefined();
    expect(bimaUser).toBeDefined();
    expect(alyaUser).toBeDefined();
    expect(nadiaUser).toBeDefined();
    expect(hendraUser).toBeDefined();
    expect(sariUser).toBeDefined();

    const math7A = await db.query.classSubjects.findFirst({
      where: and(
        eq(classSubjects.classId, class7A!.id),
        eq(classSubjects.subjectId, mathSubject!.id),
      ),
    });
    expect(math7A).toBeDefined();

    const [worksheet, materialPost] = await Promise.all([
      db.query.assignments.findFirst({
        where: eq(assignments.classSubjectId, math7A!.id),
      }),
      db.query.posts.findFirst({
        where: and(
          eq(posts.classSubjectId, math7A!.id),
          eq(posts.type, "material"),
        ),
      }),
    ]);

    expect(worksheet).toBeDefined();
    expect(materialPost).toBeDefined();

    const [
      bimaWorksheet,
      alyaWorksheet,
      hendraWorksheet,
      nadiaWorksheet,
      sariWorksheet,
      nadiaMaterial,
      sariMaterial,
      bimaMaterial,
    ] = await Promise.all([
      getCommentsForTarget(toAuthUser(bimaUser!), {
        assignmentId: worksheet!.id,
      }),
      getCommentsForTarget(toAuthUser(alyaUser!), {
        assignmentId: worksheet!.id,
      }),
      getCommentsForTarget(toAuthUser(hendraUser!), {
        assignmentId: worksheet!.id,
      }),
      getCommentsForTarget(toAuthUser(nadiaUser!), {
        assignmentId: worksheet!.id,
      }),
      getCommentsForTarget(toAuthUser(sariUser!), {
        assignmentId: worksheet!.id,
      }),
      getCommentsForTarget(toAuthUser(nadiaUser!), {
        postId: materialPost!.id,
      }),
      getCommentsForTarget(toAuthUser(sariUser!), {
        postId: materialPost!.id,
      }),
      getCommentsForTarget(toAuthUser(bimaUser!), {
        postId: materialPost!.id,
      }),
    ]);

    expect(bimaWorksheet).not.toBeNull();
    expect(bimaWorksheet!.length).toBeGreaterThan(0);
    expect(hendraWorksheet).not.toBeNull();
    expect(bimaMaterial).not.toBeNull();

    // Unenrolled 7B student and non subject teacher are blocked on both assignments and materials.
    expect(nadiaWorksheet).toBeNull();
    expect(sariWorksheet).toBeNull();
    expect(nadiaMaterial).toBeNull();
    expect(sariMaterial).toBeNull();

    const bimaCommentFromBima = bimaWorksheet!.find(
      (commentItem) => commentItem.authorId === bimaUser!.id,
    );
    const bimaCommentFromAlya = alyaWorksheet!.find(
      (commentItem) => commentItem.authorId === bimaUser!.id,
    );
    const bimaCommentFromHendra = hendraWorksheet!.find(
      (commentItem) => commentItem.authorId === bimaUser!.id,
    );

    expect(bimaCommentFromBima?.canEdit).toBe(true);
    expect(bimaCommentFromBima?.canDelete).toBe(true);

    expect(bimaCommentFromAlya?.canEdit).toBe(false);
    expect(bimaCommentFromAlya?.canDelete).toBe(false);

    expect(bimaCommentFromHendra?.canEdit).toBe(false);
    expect(bimaCommentFromHendra?.canDelete).toBe(true);
  });
});
