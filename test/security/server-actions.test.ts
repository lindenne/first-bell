import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const LOGIN_CHECK = /\b(?:require\w+|getCurrentUser)\(/;
const OPEN_ACTIONS = ["signInAction", "signOutAction"];

/** Everything exported from a "use server" file can be called by anyone. */
function findUnprotectedActions(): string[] {
  return readdirSync("src", { recursive: true, encoding: "utf8" })
    .filter((fileName) => /\.tsx?$/.test(fileName))
    .map((fileName) => readFileSync(join("src", fileName), "utf8"))
    .filter((source) => source.startsWith('"use server"'))
    .flatMap((source) => source.split(/\n(?=export async function )/).slice(1))
    .filter((actionSource) => !LOGIN_CHECK.test(actionSource))
    .map((actionSource) => /function (\w+)/.exec(actionSource)?.[1] ?? "")
    .filter((actionName) => !OPEN_ACTIONS.includes(actionName));
}

describe("server actions", () => {
  it("all check who is asking", () => {
    expect(findUnprotectedActions()).toEqual([]);
  });
});
