const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

/** Oldest first. In memory, which is enough for the one server the shop runs on. */
const attempts = new Map<string, { count: number; since: number }>();

/** Signing in, or typing one's own password again inside the panel. The two do not use up each other's attempts. */
export type PasswordCheck = "login" | "confirm";

const keyOf = (check: PasswordCheck, username: string) => `${check} ${username.trim().toLowerCase()}`;

/**
 * Uses up one of an account's attempts and returns 0, or how many milliseconds
 * to wait when there are none left. Call it before the password is checked:
 * counting the wrong ones afterwards lets any number of guesses through that
 * arrive while the first ones are still being checked.
 */
export function takeAttempt(check: PasswordCheck, username: string, now = Date.now()): number {
  for (const [key, { since }] of attempts) {
    if (now - since < WINDOW_MS) break;
    attempts.delete(key);
  }

  const key = keyOf(check, username);
  const entry = attempts.get(key);
  if (!entry) attempts.set(key, { count: 1, since: now });
  else if (entry.count >= MAX_ATTEMPTS) return entry.since + WINDOW_MS - now;
  else entry.count += 1;
  return 0;
}

/** After the right password. */
export function clearAttempts(check: PasswordCheck, username: string) {
  attempts.delete(keyOf(check, username));
}
