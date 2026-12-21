import { createHash, randomBytes } from "node:crypto";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateSegment(length: number): string {
  const bytes = randomBytes(length);
  let output = "";

  for (let index = 0; index < length; index += 1) {
    output += CODE_ALPHABET[bytes[index] % CODE_ALPHABET.length];
  }

  return output;
}

export function generateTrackingCode(): string {
  return `SAFE-${generateSegment(4)}-${generateSegment(4)}`;
}

export function normalizeTrackingCode(rawCode: string): string {
  return rawCode.trim().toUpperCase();
}

export function hashTrackingCode(rawCode: string): string {
  return createHash("sha256")
    .update(normalizeTrackingCode(rawCode))
    .digest("hex");
}
