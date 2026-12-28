"use server";

import { redirect } from "next/navigation";
import type { ActionResult } from "@/lib/actionResult";
import { destroySession, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { getStoreSettings } from "@/lib/queries";
import { revalidateStorefront } from "@/lib/revalidate";

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}

export type SiteSwitch = "orders" | "specialDay" | "countdown";

/** The quick switches of the overview. A campaign without an end in the future would be on here and off on the site. */
export async function setSiteSwitch(name: SiteSwitch, on: boolean): Promise<ActionResult> {
  await requireAdmin();
  const settings = await getStoreSettings();
  const ahead = (end: Date | null) => end != null && end.getTime() > Date.now();

  if (on && name === "specialDay" && !ahead(settings.flashSaleEndsAt)) {
    return { error: "اول توی صفحه «روز ویژه» زمان پایانش رو مشخص کن" };
  }
  if (on && name === "countdown" && !ahead(settings.discountEndsAt)) {
    return { error: "اول توی صفحه «تخفیف‌ها» زمان پایان رو مشخص کن" };
  }
  await db.storeSettings.update({
    where: { id: 1 },
    data:
      name === "orders" ? { salesPaused: !on } : name === "specialDay" ? { flashSaleEnabled: on } : { showCountdown: on },
  });
  revalidateStorefront();
}
