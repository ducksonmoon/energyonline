import "server-only";
import { createHash } from "crypto";
import { cache } from "react";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSessionToken, verifySessionToken } from "@/lib/sessionToken";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Precomputed bcrypt hash with no matching plaintext, used to keep login
 * comparison time constant when the username doesn't exist — otherwise a
 * missing user short-circuits before bcrypt runs, leaking valid usernames
 * via response timing.
 */
const DUMMY_PASSWORD_HASH = "$2b$10$19I3xEYqFyX6vtD2rHUSwec4myUrXs2JGr7/EmLMh0Pb/kabDcDwa";

export async function verifyPasswordConstantTime(password: string, hash: string | null): Promise<boolean> {
  return bcrypt.compare(password, hash ?? DUMMY_PASSWORD_HASH);
}

/** Changes with the password, so a new password ends every session opened with the old one. */
function passwordMark(passwordHash: string): string {
  return createHash("sha256").update(passwordHash).digest("base64url").slice(0, 16);
}

export async function createSession(user: { id: string; username: string; passwordHash: string }) {
  const token = await signSessionToken({ sub: user.id, pw: passwordMark(user.passwordHash) });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export type Session = { sub: string; username: string };

/** The signed-in user. A deleted account or an old password's session no longer counts, however long its cookie still lasts. */
export const getSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const payload = token ? await verifySessionToken(token) : null;
  const user = payload && (await db.adminUser.findUnique({ where: { id: payload.sub } }));
  if (!user || payload.pw !== passwordMark(user.passwordHash)) return null;
  return { sub: user.id, username: user.username };
});

/**
 * The session, or the sign-in page. Every page and action of the panel calls
 * it itself: moving between pages does not render the layout again, and the
 * proxy only knows the cookie, not whether the account still exists.
 */
export async function requireAdmin(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return session;
}

const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

/** In-memory per-username login throttle. Fine for a single-instance deployment. */
const loginAttempts = new Map<string, { count: number; firstAttempt: number }>();

export function checkLoginRateLimit(username: string): { allowed: boolean; retryAfterMs: number } {
  const key = username.trim().toLowerCase();
  const entry = loginAttempts.get(key);
  const now = Date.now();
  if (!entry || now - entry.firstAttempt > LOGIN_WINDOW_MS) return { allowed: true, retryAfterMs: 0 };
  if (entry.count >= LOGIN_MAX_ATTEMPTS) {
    return { allowed: false, retryAfterMs: LOGIN_WINDOW_MS - (now - entry.firstAttempt) };
  }
  return { allowed: true, retryAfterMs: 0 };
}

export function recordFailedLogin(username: string) {
  const key = username.trim().toLowerCase();
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now - entry.firstAttempt > LOGIN_WINDOW_MS) {
    loginAttempts.set(key, { count: 1, firstAttempt: now });
  } else {
    entry.count += 1;
  }
}

export function clearLoginAttempts(username: string) {
  loginAttempts.delete(username.trim().toLowerCase());
}
