import { describe, expect, it } from "vitest";
import {
  changeOwnPasswordSchema,
  createPostSchema,
  gradeSubmissionSchema,
  loginInputSchema,
} from "@/lib/validators";

describe("input validation schemas", () => {
  it("rejects invalid video URLs in createPostSchema", () => {
    const invalidResult = createPostSchema.safeParse({
      classSubjectIds: ["550e8400-e29b-41d4-a716-446655440000"],
      type: "material",
      title: "Chapter 1",
      content: "Notes",
      videoUrl: "javascript:alert(1)",
    });

    expect(invalidResult.success).toBe(false);
  });

  it("rejects out of range scores in gradeSubmissionSchema", () => {
    const negativeResult = gradeSubmissionSchema.safeParse({
      assignmentId: "550e8400-e29b-41d4-a716-446655440000",
      studentId: "550e8400-e29b-41d4-a716-446655440001",
      score: -5,
    });

    expect(negativeResult.success).toBe(false);
  });

  it("trims usernames and rejects blank login inputs", () => {
    const validLogin = loginInputSchema.safeParse({
      username: "  260714  ",
      password: "student123",
    });

    expect(validLogin.success).toBe(true);
    if (validLogin.success) {
      expect(validLogin.data.username).toBe("260714");
    }

    expect(
      loginInputSchema.safeParse({ username: "   ", password: "abc" }).success,
    ).toBe(false);
  });

  it("enforces password confirmation and change rules in changeOwnPasswordSchema", () => {
    expect(
      changeOwnPasswordSchema.safeParse({
        currentPassword: "oldpassword",
        newPassword: "newpassword",
        confirmPassword: "mismatch",
      }).success,
    ).toBe(false);

    expect(
      changeOwnPasswordSchema.safeParse({
        currentPassword: "samepassword",
        newPassword: "samepassword",
        confirmPassword: "samepassword",
      }).success,
    ).toBe(false);

    expect(
      changeOwnPasswordSchema.safeParse({
        currentPassword: "oldpassword",
        newPassword: "newpassword123",
        confirmPassword: "newpassword123",
      }).success,
    ).toBe(true);
  });
});
