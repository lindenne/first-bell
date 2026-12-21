import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { translateServerMessage } from "@/lib/i18n/server-messages";

const TEXT = /"[^"\n]+"|`[^`\n]+`/.source;
const MESSAGE_SOURCES: Array<{ folder: string; pattern: RegExp }> = [
  {
    folder: "src/features",
    pattern: new RegExp(`error:\\s*(?:[^"\`;{}]*\\?\\?\\s*)?(${TEXT})`, "g"),
  },
  {
    folder: "src/app/api",
    pattern: new RegExp(`error:\\s*(?:[^"\`;{}]*\\?\\?\\s*)?(${TEXT})`, "g"),
  },
  {
    folder: "src/components",
    pattern: new RegExp(`error\\s*\\?\\?\\s*(${TEXT})`, "g"),
  },
  { folder: "src/lib/validators.ts", pattern: /(?<!default\()("[A-Z][^"\n]*[ .][^"\n]*")/g },
];

function listFiles(path: string): string[] {
  if (/\.tsx?$/.test(path)) {
    return [path];
  }

  return readdirSync(path, { recursive: true, encoding: "utf8" })
    .filter((fileName) => /\.tsx?$/.test(fileName))
    .map((fileName) => join(path, fileName));
}

function collectMessages(): string[] {
  const messages = MESSAGE_SOURCES.flatMap(({ folder, pattern }) =>
    listFiles(folder).flatMap((fileName) =>
      Array.from(readFileSync(fileName, "utf8").matchAll(pattern), (match) =>
        match[1].slice(1, -1).replace(/\$\{[^}]+\}/g, "5"),
      ),
    ),
  );

  return Array.from(new Set(messages));
}

describe("server messages in Indonesian", () => {
  it("has an Indonesian version of every message a person can see", () => {
    const messages = collectMessages();
    const untranslated = messages.filter(
      (message) => translateServerMessage(message, "id") === message,
    );

    expect(messages.length).toBeGreaterThan(100);
    expect(untranslated).toEqual([]);
  });

  it("keeps the details that make a message useful", () => {
    expect(
      translateServerMessage("Score cannot exceed max score (80).", "id"),
    ).toBe("Nilai paling tinggi 80.");
    expect(translateServerMessage("Failed to upload foto.jpg", "id")).toBe(
      "File foto.jpg gagal diunggah.",
    );
    expect(
      translateServerMessage(
        "Mr. Hendra already teaches 7A (07:30 - 09:00).",
        "id",
      ),
    ).toBe("Mr. Hendra sudah mengajar di 7A (07:30 - 09:00).");
    expect(translateServerMessage("Exam is locked.", "en")).toBe(
      "Exam is locked.",
    );
  });
});
