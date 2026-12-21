import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/password";

describe("password hashing security", () => {
  it("hashes passwords with unique random salts and verifies correctly", async () => {
    const firstHash = hashPassword("student123");
    const secondHash = hashPassword("student123");

    expect(firstHash).not.toBe(secondHash);
    expect(await verifyPassword("student123", firstHash)).toBe(true);
    expect(await verifyPassword("student123", secondHash)).toBe(true);
  });

  it("rejects wrong passwords and malformed hashes", async () => {
    const storedHash = hashPassword("correct-horse-battery");

    expect(await verifyPassword("wrong-password", storedHash)).toBe(false);
    expect(await verifyPassword("correct-horse-battery", "malformed")).toBe(false);
    expect(await verifyPassword("correct-horse-battery", "salt:abcd")).toBe(false);
  });
});
