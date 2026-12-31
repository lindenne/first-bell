import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { AwsClient } from "aws4fetch";
import type { BackupStore } from "./types";

const REQUEST_TIMEOUT_MS = 10 * 60 * 1000;

/** A folder on another disk, such as a mounted network drive. */
export function createFolderStore(folder: string): BackupStore {
  const root = path.resolve(folder);

  return {
    description: root,

    async put(name, content) {
      const target = path.join(root, name);
      await mkdir(path.dirname(target), { recursive: true });
      // Rename last, so a backup cut off halfway never looks finished.
      await writeFile(`${target}.partial`, content);
      await rename(`${target}.partial`, target);
    },

    get: (name) => readFile(path.join(root, name)),

    async list(prefix) {
      const directory = path.join(root, prefix);
      const entries = await readdir(directory).catch((error: NodeJS.ErrnoException) => {
        if (error.code === "ENOENT") {
          return [];
        }

        throw error;
      });

      return entries
        .filter((entry) => !entry.endsWith(".partial"))
        .map((entry) => `${prefix}${entry}`)
        .sort();
    },
  };
}

interface BucketSettings {
  bucketUrl: string;
  accessKeyId: string;
  secretAccessKey: string;
  region?: string;
}

function readXmlValues(xml: string, tagName: string): string[] {
  const pattern = new RegExp(`<${tagName}>([^<]*)</${tagName}>`, "g");

  return [...xml.matchAll(pattern)].map((match) =>
    match[1].replaceAll("&quot;", '"').replaceAll("&amp;", "&"),
  );
}

/** Any S3 compatible bucket, such as Cloudflare R2. */
export function createBucketStore({
  bucketUrl,
  accessKeyId,
  secretAccessKey,
  region = "auto",
}: BucketSettings): BackupStore {
  const baseUrl = bucketUrl.replace(/\/+$/, "");
  const client = new AwsClient({
    accessKeyId,
    secretAccessKey,
    region,
    service: "s3",
    retries: 3,
  });

  async function send(url: string, init: RequestInit, action: string) {
    const response = await client.fetch(url, {
      ...init,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      const [reason] = readXmlValues(await response.text(), "Code");

      throw new Error(`Could not ${action}: ${response.status} ${reason ?? ""}`.trim());
    }

    return response;
  }

  return {
    description: baseUrl,

    async put(name, content) {
      await send(
        `${baseUrl}/${name}`,
        { method: "PUT", body: new Uint8Array(content) },
        `save ${name}`,
      );
    },

    async get(name) {
      const response = await send(`${baseUrl}/${name}`, {}, `read ${name}`);

      return Buffer.from(await response.arrayBuffer());
    },

    async list(prefix) {
      const names: string[] = [];
      let nextPage: string | undefined;

      do {
        const query = new URLSearchParams({ "list-type": "2", prefix });

        if (nextPage) {
          query.set("continuation-token", nextPage);
        }

        const response = await send(`${baseUrl}?${query}`, {}, "list the backups");
        const xml = await response.text();
        names.push(...readXmlValues(xml, "Key"));
        [nextPage] = readXmlValues(xml, "NextContinuationToken");
      } while (nextPage);

      return names.sort();
    },
  };
}
