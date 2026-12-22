import { afterEach, describe, expect, it, vi } from "vitest";
import { assertLocalDatabase } from "@/db/demo-guard";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("demo data guard", () => {
  it("allows a local database", () => {
    expect(() =>
      assertLocalDatabase("postgresql://user:pass@localhost:5432/app"),
    ).not.toThrow();
  });

  it.each([undefined, "", "postgresql://user:pass@db.example.com:5432/app"])(
    "refuses %s",
    (connectionString) => {
      expect(() => assertLocalDatabase(connectionString)).toThrow();
    },
  );

  it("refuses a local database in production", () => {
    vi.stubEnv("NODE_ENV", "production");

    expect(() =>
      assertLocalDatabase("postgresql://user:pass@localhost:5432/app"),
    ).toThrow();
  });
});
