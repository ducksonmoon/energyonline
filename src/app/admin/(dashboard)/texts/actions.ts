"use server";

import type { ActionResult } from "@/lib/actionResult";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { revalidateStorefront } from "@/lib/revalidate";
import { cleanSiteTexts, type SiteTexts } from "@/lib/siteTexts";

export async function saveSiteTexts(input: SiteTexts): Promise<ActionResult> {
  await requireAdmin();
  const result = cleanSiteTexts(input);
  if ("error" in result) return result;
  await db.storeSettings.update({ where: { id: 1 }, data: { siteTexts: result.texts } });
  revalidateStorefront();
}
