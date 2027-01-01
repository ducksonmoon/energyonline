import { toFa } from "@/lib/format";

export const MIN_PASSWORD = 10;
/** bcrypt reads no more than this, and would take any ending after it as right. */
const MAX_BYTES = 72;
/** What is tried first, by people and by programs. */
const GUESSED_FIRST = ["password", "qwerty", "123456", "energie", "energonline"];

export const PASSWORD_HINT = `حداقل ${toFa(MIN_PASSWORD)} کاراکتر، نه فقط عدد`;

/** Why a new password is too easy to guess, or null when it is good. */
export function passwordProblem(password: string, username: string): string | null {
  if (password.length < MIN_PASSWORD) return `رمز عبور باید حداقل ${toFa(MIN_PASSWORD)} کاراکتر باشه`;
  if (new TextEncoder().encode(password).length > MAX_BYTES) return "رمز عبور خیلی بلنده";
  // Phone numbers and dates.
  if (/^[\p{Nd}\s.+/-]+$/u.test(password)) return "رمز عبور نمی‌تونه فقط عدد باشه";
  if (new Set(password).size < 5) return "رمز عبور خیلی ساده‌ست";

  const text = password.toLowerCase();
  const name = username.trim().toLowerCase();
  if (name && text.includes(name)) return "نام کاربری رو توی رمز نذار";
  if (GUESSED_FIRST.some((word) => text.includes(word))) return "این رمز رو راحت می‌شه حدس زد";
  return null;
}
