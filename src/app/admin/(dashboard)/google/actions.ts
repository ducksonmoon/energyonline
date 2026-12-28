"use server";

import type { ActionResult } from "@/lib/actionResult";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { revalidateStorefront } from "@/lib/revalidate";
import { verificationCode } from "@/lib/seo";

export async function saveGoogleSettings(input: {
  siteTitle: string;
  siteDescription: string;
  googleVerification: string;
}): Promise<ActionResult> {
  await requireAdmin();
  const siteTitle = input.siteTitle.trim();
  const siteDescription = input.siteDescription.trim();
  if (!siteTitle) return { error: "عنوان سایت خالیه" };
  if (!siteDescription) return { error: "توضیح سایت خالیه" };
  const googleVerification = verificationCode(input.googleVerification);
  if (googleVerification == null) return { error: "کد تایید درست نیست. همون چیزی رو که سرچ کنسول می‌ده کامل کپی کن" };

  await db.storeSettings.update({ where: { id: 1 }, data: { siteTitle, siteDescription, googleVerification } });
  revalidateStorefront();
}
