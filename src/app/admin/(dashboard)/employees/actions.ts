"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/actionResult";
import { createSession, hashPassword, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

const username = z
  .string()
  .trim()
  .min(3, "نام کاربری باید حداقل ۳ کاراکتر باشه")
  .regex(/^[a-zA-Z0-9_.-]+$/, "نام کاربری فقط می‌تونه حروف انگلیسی، عدد، نقطه، خط تیره یا زیرخط داشته باشه");
const password = z.string().min(6, "رمز عبور باید حداقل ۶ کاراکتر باشه");

export async function createEmployee(input: { username: string; password: string }): Promise<ActionResult> {
  await requireAdmin();
  const parsed = z.object({ username, password }).safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const existing = await db.adminUser.findUnique({ where: { username: parsed.data.username } });
  if (existing) return { error: "این نام کاربری قبلا استفاده شده" };

  const passwordHash = await hashPassword(parsed.data.password);
  await db.adminUser.create({ data: { username: parsed.data.username, passwordHash } });
  revalidatePath("/admin/employees");
}

/** Signs the account out everywhere, because a session belongs to the password it was opened with. */
export async function changePassword(id: string, newPassword: string): Promise<ActionResult> {
  const session = await requireAdmin();
  const parsed = password.safeParse(newPassword);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const user = await db.adminUser.update({ where: { id }, data: { passwordHash: await hashPassword(parsed.data) } });
  if (id === session.sub) await createSession(user);
}

export async function deleteEmployee(id: string): Promise<ActionResult> {
  const session = await requireAdmin();
  if (id === session.sub) return { error: "نمی‌تونی حساب خودت رو حذف کنی" };
  await db.adminUser.delete({ where: { id } });
  revalidatePath("/admin/employees");
}
