import "dotenv/config";
import { randomUUID } from "node:crypto";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { Client, Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { restoreBackup, runBackup } from "@/backup/backup";
import { createBackupKey, readBackupKey } from "@/backup/encryption";
import { createBucketStore, createFolderStore } from "@/backup/stores";
import { runMigrations } from "@/db/run-migrations";

const adminPool = new Pool({ connectionString: process.env.DATABASE_URL });
const createdDatabases: string[] = [];
const key = readBackupKey(createBackupKey());
const uploadName = `${randomUUID()}.pdf`;
let workFolder = "";
let uploadDirectory = "";
let sourceUrl = "";

async function createDatabase(): Promise<string> {
  const databaseName = `first_bell_test_${randomUUID().replaceAll("-", "")}`;
  await adminPool.query(`CREATE DATABASE ${databaseName}`);
  createdDatabases.push(databaseName);
  const url = new URL(process.env.DATABASE_URL ?? "postgresql://localhost");
  url.pathname = `/${databaseName}`;

  return url.href;
}

async function query(connectionString: string, sql: string) {
  const client = new Client({ connectionString });
  await client.connect();

  try {
    return (await client.query(sql)).rows;
  } finally {
    await client.end();
  }
}

function readUsers(connectionString: string) {
  return query(connectionString, "SELECT * FROM users ORDER BY username");
}

describe("backups", () => {
  beforeAll(async () => {
    workFolder = await mkdtemp(path.join(tmpdir(), "first-bell-backup-"));
    uploadDirectory = await mkdtemp(path.join(workFolder, "uploads-"));
    sourceUrl = await createDatabase();
    await runMigrations({ connectionString: sourceUrl });
    await query(
      sourceUrl,
      `INSERT INTO users (username, password_hash, full_name, role)
       VALUES ('260701', 'hash', 'Alya Rahmawati', 'student'),
              ('260702', 'hash', 'Bayu Siregar', 'student')`,
    );
    await writeFile(path.join(uploadDirectory, uploadName), "homework");
  });

  afterAll(async () => {
    for (const databaseName of createdDatabases) {
      await adminPool.query(`DROP DATABASE IF EXISTS ${databaseName}`);
    }

    await adminPool.end();
    await rm(workFolder, { recursive: true, force: true });
  });

  it("brings back every student and file in a new place", async () => {
    const store = createFolderStore(path.join(workFolder, "store"));
    const source = { connectionString: sourceUrl, uploadDirectory, store, key };
    const firstBackup = await runBackup(source);
    const secondBackup = await runBackup(source);

    expect(firstBackup).toMatchObject({ newFileCount: 1, missingFiles: [] });
    expect(secondBackup).toMatchObject({ newFileCount: 0, storedFileCount: 1 });
    expect(await store.list("monthly/")).toHaveLength(1);

    const connectionString = await createDatabase();
    const restoredUploads = path.join(workFolder, "restored");
    const target = { connectionString, uploadDirectory: restoredUploads, store, key };
    const result = await restoreBackup(target);

    expect(result.backupName).toBe(secondBackup.backupName);
    expect(await readUsers(connectionString)).toEqual(await readUsers(sourceUrl));
    expect(await readdir(restoredUploads)).toEqual([uploadName]);
    expect(await readFile(path.join(restoredUploads, uploadName), "utf8")).toBe(
      "homework",
    );

    // The new database is in use now, so a second restore must not touch it.
    await expect(restoreBackup(target)).rejects.toThrow("not empty");
  });

  it("keeps names and files unreadable without the key", async () => {
    const store = createFolderStore(path.join(workFolder, "secret-store"));
    const { backupName } = await runBackup({
      connectionString: sourceUrl,
      uploadDirectory,
      store,
      key,
    });
    const storedFile = await store.get(`files/${uploadName}`);

    expect(storedFile.includes("homework")).toBe(false);
    await expect(
      restoreBackup({
        connectionString: await createDatabase(),
        uploadDirectory: path.join(workFolder, "wrong-key"),
        store,
        key: readBackupKey(createBackupKey()),
        backupName,
      }),
    ).rejects.toThrow("could not be opened");
  });

  it("says so when the uploads folder is wrong", async () => {
    const connectionString = await createDatabase();
    await runMigrations({ connectionString });
    await query(
      connectionString,
      `INSERT INTO school_profiles (id, school_name, short_name, logo_storage_key)
       VALUES ('test', 'SMP', 'SMP', 'logo.png')`,
    );
    const result = await runBackup({
      connectionString,
      uploadDirectory: path.join(workFolder, "not-here"),
      store: createFolderStore(path.join(workFolder, "warning-store")),
      key,
    });

    expect(result).toMatchObject({
      missingFiles: ["logo.png"],
      mentionedFileCount: 1,
    });
  });

  it("signs bucket requests, reads every page and reports a refusal", async () => {
    const objects = new Map<string, Buffer>();
    const authorizations: string[] = [];
    let isRefusing = false;
    const server = createServer(async (request, response) => {
      const chunks: Buffer[] = [];

      for await (const chunk of request) {
        chunks.push(chunk);
      }

      authorizations.push(request.headers.authorization ?? "");
      const url = new URL(request.url ?? "/", "http://localhost");
      const name = url.pathname.replace("/school/", "");

      if (isRefusing) {
        response.writeHead(403).end("<Error><Code>AccessDenied</Code></Error>");
      } else if (request.method === "PUT") {
        objects.set(name, Buffer.concat(chunks));
        response.end();
      } else if (url.searchParams.has("list-type")) {
        const prefix = url.searchParams.get("prefix") ?? "";
        const names = [...objects.keys()].filter((item) => item.startsWith(prefix));
        const position = Number(url.searchParams.get("continuation-token") ?? 0);
        const next =
          position + 1 < names.length
            ? `<NextContinuationToken>${position + 1}</NextContinuationToken>`
            : "";
        const item = names[position] ? `<Key>${names[position]}</Key>` : "";
        response.end(`<ListBucketResult>${item}${next}</ListBucketResult>`);
      } else {
        response.end(objects.get(name));
      }
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;
    const store = createBucketStore({
      bucketUrl: `http://127.0.0.1:${port}/school/`,
      accessKeyId: "test-id",
      secretAccessKey: "test-secret",
    });

    try {
      await store.put("files/one.pdf", Buffer.from("one"));
      await store.put("files/two.pdf", Buffer.from("two"));

      expect(await store.list("files/")).toEqual(["files/one.pdf", "files/two.pdf"]);
      expect((await store.get("files/two.pdf")).toString()).toBe("two");
      expect(
        authorizations.every((value) => /^AWS4-HMAC-SHA256 .*\/auto\/s3\//.test(value)),
      ).toBe(true);

      isRefusing = true;
      await expect(store.list("files/")).rejects.toThrow("403 AccessDenied");
    } finally {
      server.close();
    }
  });
});
