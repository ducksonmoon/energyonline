"use server";

import { z } from "zod";
import type { ActionResult } from "@/lib/actionResult";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { revalidateStorefront } from "@/lib/revalidate";
import { savePrices, type PriceChange } from "@/lib/savePrices";

const schema = z.object({
  flashSaleEnabled: z.boolean(),
  flashSaleEndsAt: z.date().nullable(),
  flashSaleTitle: z.string().trim().min(1, "عنوان بزرگ خالیه"),
  flashSaleSubtitle: z.string().trim(),
  flashSaleBannerText: z.string().trim().min(1, "متن بنر خالیه"),
});

export async function saveSpecialDay(
  input: z.input<typeof schema> & { prices: PriceChange[] }
): Promise<ActionResult> {
  await requireAdmin();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { flashSaleEnabled, flashSaleEndsAt } = parsed.data;
  if (flashSaleEnabled && !(flashSaleEndsAt && flashSaleEndsAt.getTime() > Date.now())) {
    return { error: "برای روشن کردن روز ویژه، یک زمان پایان در آینده انتخاب کن" };
  }

  const result = await savePrices("flashPrice", input.prices);
  if (result) return result;
  await db.storeSettings.update({ where: { id: 1 }, data: parsed.data });
  revalidateStorefront();
}
