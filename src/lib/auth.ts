import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";

const SESSION_COOKIE_NAME = "first_bell_session";
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
const SESSION_TOKEN_BYTES = 32;

export type UserRole = "admin" | "teacher" | "student";

export interface AuthenticatedUser {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  isCounselor: boolean;
}

export function hashSessionToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export function getRoleHomePath(role: UserRole): string {
  if (role === "admin") {
    return "/admin";
  }

  if (role === "teacher") {
    return "/teacher";
  }

  return "/student";
}

export async function createSession(userId: string): Promise<void> {
  const rawToken = randomBytes(SESSION_TOKEN_BYTES).toString("base64url");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);

  await db.delete(sessions).where(lt(sessions.expiresAt, sql`NOW()`));

  // Store only the SHA256 digest so a leaked sessions table cannot be replayed as cookies.
  await db.insert(sessions).values({
    id: tokenHash,
    userId,
    expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function destroyCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (rawToken) {
    const tokenHash = hashSessionToken(rawToken);
    await db.delete(sessions).where(eq(sessions.id, tokenHash));
  }

  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.userId, userId));
}

export async function getUserBySessionToken(
  rawToken: string,
): Promise<AuthenticatedUser | null> {
  const tokenHash = hashSessionToken(rawToken);

  // Compare expiration with Postgres NOW() to avoid clock skew and Next.js prerender time checks.
  const [sessionUser] = await db
    .select({
      id: users.id,
      username: users.username,
      fullName: users.fullName,
      role: users.role,
      isCounselor: users.isCounselor,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.id, tokenHash),
        gt(sessions.expiresAt, sql`NOW()`),
        eq(users.isActive, true),
      ),
    );

  return sessionUser ?? null;
}

export const getCurrentUser = cache(
  async (): Promise<AuthenticatedUser | null> => {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    if (!rawToken) {
      return null;
    }

    return getUserBySessionToken(rawToken);
  },
);

export async function requireUser(): Promise<AuthenticatedUser> {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/login");
  }

  return currentUser;
}

export async function requireRole(
  expectedRole: UserRole,
): Promise<AuthenticatedUser> {
  const currentUser = await requireUser();

  if (currentUser.role !== expectedRole) {
    redirect(getRoleHomePath(currentUser.role));
  }

  return currentUser;
}
