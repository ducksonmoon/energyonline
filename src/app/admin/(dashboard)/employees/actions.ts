"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/actionResult";
import { checkPassword, createSession, hashPassword, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { passwordProblem } from "@/lib/password";

const username = z
  .string()
  .trim()
  .min(3, "نام کاربری باید حداقل ۳ کاراکتر باشه")
  .max(64, "نام کاربری خیلی بلنده")
  .regex(/^[a-zA-Z0-9_.-]+$/, "نام کاربری فقط می‌تونه حروف انگلیسی، عدد، نقطه، خط تیره یا زیرخط داشته باشه");
const password = z.string().max(200, "رمز عبور خیلی بلنده");

/**
 * A new account or a new password is a way into the panel that stays. An open
 * session is not enough for it, or a phone left on the counter would be: it
 * also takes the password of whoever is signed in.
 */
export async function createEmployee(input: {
  username: string;
  password: string;
  ownPassword: string;
}): Promise<ActionResult> {
  const session = await requireAdmin();
  const parsed = z.object({ username, password, ownPassword: password }).safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const problem = passwordProblem(parsed.data.password, parsed.data.username);
  if (problem) return { error: problem };
  const own = await checkPassword("confirm", session.username, parsed.data.ownPassword);
  if ("error" in own) return own;

  const existing = await db.adminUser.findUnique({ where: { username: parsed.data.username } });
  if (existing) return { error: "این نام کاربری قبلا استفاده شده" };

  const passwordHash = await hashPassword(parsed.data.password);
  await db.adminUser.create({ data: { username: parsed.data.username, passwordHash } });
  revalidatePath("/admin/employees");
}

/** Signs the account out everywhere, because a session belongs to the password it was opened with. */
export async function changePassword(id: string, newPassword: string, ownPassword: string): Promise<ActionResult> {
  const session = await requireAdmin();
  const parsed = z
    .object({ id: z.string(), newPassword: password, ownPassword: password })
    .safeParse({ id, newPassword, ownPassword });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const account = await db.adminUser.findUnique({ where: { id: parsed.data.id } });
  if (!account) return { error: "این حساب دیگه وجود نداره" };
  const problem = passwordProblem(parsed.data.newPassword, account.username);
  if (problem) return { error: problem };
  const own = await checkPassword("confirm", session.username, parsed.data.ownPassword);
  if ("error" in own) return own;

  const user = await db.adminUser.update({
    where: { id: account.id },
    data: { passwordHash: await hashPassword(parsed.data.newPassword) },
  });
  if (user.id === session.sub) await createSession(user);
}

export async function deleteEmployee(id: string): Promise<ActionResult> {
  const session = await requireAdmin();
  if (id === session.sub) return { error: "نمی‌تونی حساب خودت رو حذف کنی" };
  await db.adminUser.delete({ where: { id } });
  revalidatePath("/admin/employees");
}
