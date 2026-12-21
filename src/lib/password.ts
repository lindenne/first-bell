import {
  randomBytes,
  scrypt,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify<string, string, number, Buffer>(scrypt);

const KEY_LENGTH_BYTES = 64;
const SALT_LENGTH_BYTES = 16;

export function hashPassword(plainPassword: string): string {
  const salt = randomBytes(SALT_LENGTH_BYTES).toString("hex");
  const derivedKey = scryptSync(plainPassword, salt, KEY_LENGTH_BYTES).toString(
    "hex",
  );

  return `${salt}:${derivedKey}`;
}

/** Same result as hashPassword, without holding up other visitors. */
export async function hashPasswordInBackground(
  plainPassword: string,
): Promise<string> {
  const salt = randomBytes(SALT_LENGTH_BYTES).toString("hex");
  const derivedKey = await scryptAsync(plainPassword, salt, KEY_LENGTH_BYTES);

  return `${salt}:${derivedKey.toString("hex")}`;
}

export async function verifyPassword(
  plainPassword: string,
  storedHash: string,
): Promise<boolean> {
  const parts = storedHash.split(":");
  if (parts.length !== 2) {
    return false;
  }

  const [salt, expectedHex] = parts;
  const expectedBuffer = Buffer.from(expectedHex, "hex");
  const derivedBuffer = await scryptAsync(plainPassword, salt, KEY_LENGTH_BYTES);

  // Use constant time comparison so attackers cannot infer hash bytes from latency.
  if (expectedBuffer.length !== derivedBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, derivedBuffer);
}
