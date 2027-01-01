import "server-only";
import { createHash } from "crypto";
import { cache } from "react";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { AdminUser } from "@/generated/prisma";
import { db } from "@/lib/db";
import { toFa } from "@/lib/format";
import { clearAttempts, takeAttempt, type PasswordCheck } from "@/lib/loginLimit";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSessionToken, verifySessionToken } from "@/lib/sessionToken";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

/**
 * Precomputed bcrypt hash with no matching plaintext, used to keep login
 * comparison time constant when the username doesn't exist — otherwise a
 * missing user short-circuits before bcrypt runs, leaking valid usernames
 * via response timing.
 */
const DUMMY_PASSWORD_HASH = "$2b$10$19I3xEYqFyX6vtD2rHUSwec4myUrXs2JGr7/EmLMh0Pb/kabDcDwa";

/** The account, if this is its password. Every check of a password goes through here, so that none goes around the limit on guesses. */
export async function checkPassword(
  check: PasswordCheck,
  username: string,
  password: string
): Promise<{ error: string } | { user: AdminUser }> {
  const wait = takeAttempt(check, username);
  if (wait > 0) {
    return { error: `تلاش‌های ناموفق زیاد بود. ${toFa(Math.ceil(wait / 60000))} دقیقه دیگه دوباره امتحان کن` };
  }

  const user = await db.adminUser.findUnique({ where: { username } });
  const right = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
  if (!user || !right) return { error: check === "login" ? "نام کاربری یا رمز عبور اشتباهه" : "رمز فعلی خودت اشتباهه" };

  clearAttempts(check, username);
  return { user };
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
