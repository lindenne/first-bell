import "dotenv/config";
import { existsSync } from "node:fs";
import { eq, inArray } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db, postgresPool } from "@/db";
import { attachments, posts } from "@/db/schema";
import { resolveSafeStoragePath, saveUploadedFile } from "@/lib/storage";
import { deleteUnusedFiles, findStorageKeys } from "@/lib/stored-files";

describe("deleting stored files", () => {
  afterAll(async () => {
    await postgresPool.end();
  });

  it("keeps a shared file until the last post that uses it is gone", async () => {
    const lesson = await db.query.classSubjects.findFirst();
    const storedFile = await saveUploadedFile(
      Buffer.from("%PDF-1.7 shared notes"),
      "notes.pdf",
    );

    if (!lesson || !storedFile) {
      throw new Error("The seeded lesson or the test file is missing");
    }

    const createdPosts = await db
      .insert(posts)
      .values(
        ["First", "Second"].map((title) => ({
          classSubjectId: lesson.id,
          authorId: lesson.teacherId,
          type: "material" as const,
          title,
          content: "Shared file",
        })),
      )
      .returning();

    await db
      .insert(attachments)
      .values(
        createdPosts.map((post) => ({ ...storedFile, postId: post.id })),
      );

    const filePath = resolveSafeStoragePath(storedFile.storageKey) as string;

    for (const [postIndex, post] of createdPosts.entries()) {
      const storageKeys = await findStorageKeys(eq(attachments.postId, post.id));
      expect(storageKeys).toEqual([storedFile.storageKey]);

      await db.delete(posts).where(inArray(posts.id, [post.id]));
      await deleteUnusedFiles(storageKeys);

      const isLastPost = postIndex === createdPosts.length - 1;
      expect(existsSync(filePath)).toBe(!isLastPost);
    }
  });
});
