import { z } from "zod";

/**
 * The shop's wording that the admin edits under "متن‌های سایت". Stored as one
 * JSON column; a part that is missing or damaged falls back to its default, so
 * a bad row can never take the shop down.
 */
const text = z.string().trim();
const measure = z.number().min(0).max(300);

const DEFAULTS = {
  tagline: "انتخاب‌شده برای شما، از ترکیه.",
  faqs: [
    {
      q: "آیا موجودی سایت واقعی است؟",
      a: "بله. هر محصولی که در سایت می‌بینید، در فروشگاه موجود است. به‌محض تمام شدن یک سایز، روی آن خط می‌خورد و دیگر قابل انتخاب نیست.",
    },
    {
      q: "چگونه از سایزبندی مطمئن شوم؟",
      a: "موجودی دقیق هر سایز کنار آن نوشته شده است. اگر تردید دارید، راهنمای سایز را در صفحه محصول ببینید.",
    },
    {
      q: "آیا تخفیف‌ها همیشگی هستند؟",
      a: "خیر. تخفیف‌ها فقط برای تعداد محدودی از محصولات و تا پایان موجودی همان‌هاست.",
    },
    {
      q: "شرایط بازگشت کالا چیست؟",
      a: "همه محصولات ضمانت اصالت دارند. اگر کالا مشکل داشته باشد، تا ۲۴ ساعت پس از دریافت می‌توانید آن را برگردانید. اتیکت و برچسب باید دست‌نخورده و متصل باشد.",
    },
  ],
  steps: [
    "لباس و سایز را انتخاب کنید.",
    "متن سفارش را با یک لمس کپی کنید و در دایرکت بفرستید.",
    "فروشگاه موجودی را تأیید و ارسال را هماهنگ می‌کند.",
  ],
  facts: [
    { title: "اورجینال.", text: "خریداری‌شده از ترکیه." },
    { title: "همین حالا در فروشگاه.", text: "موجودی سایت، موجودی واقعی فروشگاه است." },
    { title: "بازگشت تا ۲۴ ساعت.", text: "اگر کالا مشکل داشت و اتیکت آن جدا نشده بود." },
  ],
  sizeGuide: [
    { size: "S", chest: 92, waist: 74, length: 66 },
    { size: "M", chest: 98, waist: 80, length: 68 },
    { size: "L", chest: 104, waist: 86, length: 70 },
    { size: "XL", chest: 110, waist: 92, length: 72 },
  ],
};

const siteTextsSchema = z.object({
  tagline: text,
  faqs: z.array(z.object({ q: text.min(1), a: text.min(1) })).max(20),
  steps: z.array(text.min(1)).max(6),
  facts: z.array(z.object({ title: text.min(1), text })).max(6),
  sizeGuide: z.array(z.object({ size: text.min(1), chest: measure, waist: measure, length: measure })).max(12),
});

export type SiteTexts = z.infer<typeof siteTextsSchema>;

export function parseSiteTexts(value: unknown): SiteTexts {
  const saved = typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
  const part = <K extends keyof SiteTexts>(key: K) => {
    const parsed = siteTextsSchema.shape[key].safeParse(saved[key]);
    return (parsed.success ? parsed.data : DEFAULTS[key]) as SiteTexts[K];
  };
  return {
    tagline: part("tagline"),
    faqs: part("faqs"),
    steps: part("steps"),
    facts: part("facts"),
    sizeGuide: part("sizeGuide"),
  };
}

/** What the admin's form sends: rows left completely empty are dropped, half-filled ones are refused. */
export function cleanSiteTexts(input: SiteTexts): { texts: SiteTexts } | { error: string } {
  const parsed = siteTextsSchema.safeParse({
    ...input,
    faqs: input.faqs.filter((f) => f.q.trim() || f.a.trim()),
    steps: input.steps.filter((s) => s.trim()),
    facts: input.facts.filter((f) => f.title.trim() || f.text.trim()),
    sizeGuide: input.sizeGuide.filter((r) => r.size.trim() || r.chest || r.waist || r.length),
  });
  if (parsed.success) return { texts: parsed.data };
  const errors: Record<string, string> = {
    faqs: "هر پرسش باید هم متن پرسش داشته باشه هم پاسخ",
    facts: "هر نکته باید عنوان داشته باشه",
    sizeGuide: "راهنمای سایز کامل نیست. هر ردیف اسم سایز و اندازه می‌خواد",
  };
  return { error: errors[String(parsed.error.issues[0]?.path[0])] ?? "متن‌ها کامل نیست" };
}
