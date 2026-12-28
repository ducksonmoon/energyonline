"use server";

import type { ActionResult } from "@/lib/actionResult";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { revalidateStorefront } from "@/lib/revalidate";
import { savePrices, type PriceChange } from "@/lib/savePrices";

export async function saveDiscounts(input: {
  showCountdown: boolean;
  discountEndsAt: Date | null;
  prices: PriceChange[];
}): Promise<ActionResult> {
  await requireAdmin();
  const { showCountdown, discountEndsAt, prices } = input;
  if (showCountdown && !discountEndsAt) return { error: "برای شمارش معکوس روز پایان رو انتخاب کن" };

  const result = await savePrices("discountPrice", prices);
  if (result) return result;
  await db.storeSettings.update({ where: { id: 1 }, data: { showCountdown, discountEndsAt } });
  revalidateStorefront();
}
