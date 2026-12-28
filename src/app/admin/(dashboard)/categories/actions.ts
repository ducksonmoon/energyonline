"use server";

import { z } from "zod";
import type { ActionResult } from "@/lib/actionResult";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { revalidateStorefront } from "@/lib/revalidate";
import { RESERVED_CATEGORY_KEYS } from "@/lib/shop";

const label = z.string().trim().min(1, "عنوان دسته‌بندی خالیه");
const newCategory = z.object({
  label,
  key: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, "کلید فقط می‌تونه حروف کوچک انگلیسی، عدد و خط تیره داشته باشه")
    .refine((key) => !RESERVED_CATEGORY_KEYS.includes(key), "این کلید رو خود سایت استفاده می‌کنه"),
  iconKey: z.string().min(1),
});

export async function createCategory(input: z.input<typeof newCategory>): Promise<ActionResult> {
  await requireAdmin();
  const parsed = newCategory.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const existing = await db.category.findUnique({ where: { key: parsed.data.key } });
  if (existing) return { error: "این کلید قبلا استفاده شده" };

  const last = await db.category.aggregate({ _max: { sortOrder: true } });
  await db.category.create({ data: { ...parsed.data, sortOrder: (last._max.sortOrder ?? -1) + 1 } });
  revalidateStorefront();
}

/** Names, icons and the order of the list as it was sent. */
export async function saveCategories(
  input: { id: string; label: string; iconKey: string }[]
): Promise<ActionResult> {
  await requireAdmin();
  const parsed = z.array(z.object({ id: z.string(), label, iconKey: z.string().min(1) })).safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  await db.$transaction(
    parsed.data.map(({ id, ...data }, sortOrder) => db.category.update({ where: { id }, data: { ...data, sortOrder } }))
  );
  revalidateStorefront();
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  await requireAdmin();
  const productCount = await db.product.count({ where: { categoryId: id } });
  if (productCount > 0) return { error: "این دسته‌بندی محصول داره. اول محصولاتش رو جابه‌جا یا حذف کن" };
  await db.category.delete({ where: { id } });
  revalidateStorefront();
}
