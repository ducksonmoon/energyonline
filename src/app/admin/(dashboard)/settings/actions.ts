"use server";

import { z } from "zod";
import type { ActionResult } from "@/lib/actionResult";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { revalidateStorefront } from "@/lib/revalidate";

const required = (name: string) => z.string().trim().min(1, `${name} خالیه`);
const handle = (name: string) =>
  required(name).transform((v) => v.replace(/^https?:\/\/[^/]+\//, "").replace(/^@/, "").replace(/[/?].*$/, ""));

const schema = z.object({
  salesPaused: z.boolean(),
  salesPausedMessage: required("پیام توقف سفارش"),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "کد رنگ باید مثل #F4C81A باشه"),
  gridDensity: z.enum(["comfortable", "compact"]),
  city: required("شهر"),
  address: required("آدرس"),
  mapUrl: z.url({ protocol: /^https?$/, error: "لینک گوگل مپ درست نیست" }),
  mapLat: z.number("عرض جغرافیایی درست نیست").min(-90, "عرض جغرافیایی درست نیست").max(90, "عرض جغرافیایی درست نیست"),
  mapLng: z.number("طول جغرافیایی درست نیست").min(-180, "طول جغرافیایی درست نیست").max(180, "طول جغرافیایی درست نیست"),
  hoursWeekday: required("ساعت کاری"),
  hoursThursday: required("ساعت کاری"),
  hoursFriday: required("ساعت کاری"),
  phone: required("تلفن فروشگاه"),
  phoneTurkey: required("تلفن سفارش از ترکیه"),
  instagramHandle: handle("آیدی اینستاگرام"),
  telegramHandle: handle("آیدی تلگرام"),
});

export type SettingsInput = z.input<typeof schema>;

export async function saveSettings(input: SettingsInput): Promise<ActionResult> {
  await requireAdmin();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db.storeSettings.update({ where: { id: 1 }, data: parsed.data });
  revalidateStorefront();
}
