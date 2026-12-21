"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import type { ActionResult } from "@/features/types";
import {
  createSession,
  destroyCurrentSession,
  getRoleHomePath,
  requireUser,
  revokeAllUserSessions,
} from "@/lib/auth";
import { getServerI18n } from "@/lib/i18n/server";
import {
  hashPassword,
  hashPasswordInBackground,
  verifyPassword,
} from "@/lib/password";
import {
  accountLoginRateLimiter,
  loginRateLimiter,
  passwordChangeRateLimiter,
} from "@/lib/rate-limit";
import { changeOwnPasswordSchema, loginInputSchema } from "@/lib/validators";

// Precompute one dummy hash so unknown usernames still run scrypt and resist timing enumeration.
const DUMMY_PASSWORD_HASH = hashPassword("dummy-timing-shield-secret");

async function getClientKey(username: string): Promise<string> {
  const headerStore = await headers();
  const forwardedFor = headerStore.get("x-forwarded-for");
  const clientIp = forwardedFor
    ? forwardedFor.split(",")[0].trim()
    : "local";

  return `${clientIp}:${username.toLowerCase()}`;
}

export async function signInAction(input: {
  username: string;
  password: string;
}): Promise<ActionResult> {
  const { dictionary } = await getServerI18n();
  const parsed = loginInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: dictionary.auth.invalidCredentials };
  }

  const { username, password } = parsed.data;
  const rateLimitKey = await getClientKey(username);
  const accountKey = username.toLowerCase();
  const limitState = [
    loginRateLimiter.checkBlocked(rateLimitKey),
    accountLoginRateLimiter.checkBlocked(accountKey),
  ].find((state) => state.isBlocked);

  if (limitState) {
    return {
      ok: false,
      error: dictionary.auth.tooManyAttempts.replace(
        "{seconds}",
        String(limitState.retryAfterSeconds),
      ),
    };
  }

  const userRecord = await db.query.users.findFirst({
    where: eq(users.username, username),
  });

  const isPasswordValid = await verifyPassword(
    password,
    userRecord?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );

  if (!userRecord?.isActive || !isPasswordValid) {
    loginRateLimiter.recordFailure(rateLimitKey);
    accountLoginRateLimiter.recordFailure(accountKey);

    return { ok: false, error: dictionary.auth.invalidCredentials };
  }

  loginRateLimiter.reset(rateLimitKey);
  accountLoginRateLimiter.reset(accountKey);
  await createSession(userRecord.id);
  redirect(getRoleHomePath(userRecord.role));
}

export async function signOutAction(): Promise<void> {
  await destroyCurrentSession();
  redirect("/login");
}

export async function changeOwnPasswordAction(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<ActionResult> {
  const currentUser = await requireUser();
  const limitState = passwordChangeRateLimiter.checkBlocked(currentUser.id);

  if (limitState.isBlocked) {
    return {
      ok: false,
      error: `Too many attempts. Please wait ${limitState.retryAfterSeconds} seconds.`,
    };
  }

  const parsed = changeOwnPasswordSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid password input.",
    };
  }

  const userRecord = await db.query.users.findFirst({
    where: eq(users.id, currentUser.id),
  });

  if (!userRecord || !userRecord.isActive) {
    return { ok: false, error: "Account not available." };
  }

  const isCurrentValid = await verifyPassword(
    parsed.data.currentPassword,
    userRecord.passwordHash,
  );

  if (!isCurrentValid) {
    passwordChangeRateLimiter.recordFailure(currentUser.id);

    return { ok: false, error: "Current password is incorrect." };
  }

  passwordChangeRateLimiter.reset(currentUser.id);

  const passwordHash = await hashPasswordInBackground(parsed.data.newPassword);

  await db
    .update(users)
    .set({ passwordHash })
    .where(eq(users.id, currentUser.id));

  // Rotate sessions so any other signed in devices are logged out after a password change.
  await revokeAllUserSessions(currentUser.id);
  await createSession(currentUser.id);

  return { ok: true };
}
