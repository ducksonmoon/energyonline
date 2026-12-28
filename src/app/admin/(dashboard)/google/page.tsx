import Link from "next/link";
import { Check } from "lucide-react";
import { GoogleForm } from "@/components/admin/GoogleForm";
import { linkButton, PageHead, SectionTitle, Thumb } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { toFa } from "@/lib/format";
import { getProductsWithRelations, getStoreSettings } from "@/lib/queries";
import { MIN_DESCRIPTION } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export default async function AdminGooglePage() {
  await requireAdmin();
  const [settings, products] = await Promise.all([getStoreSettings(), getProductsWithRelations()]);
  const { siteTitle, siteDescription, googleVerification } = settings;
  const pages = 1 + new Set(products.map((p) => p.categoryId)).size + products.length;

  const weak = products.flatMap((p) => {
    const missing = [
      p.images.length === 0 && "عکس نداره",
      p.description.trim().length < MIN_DESCRIPTION && (p.description.trim() ? "توضیحش کوتاهه" : "توضیح نداره"),
    ].filter(Boolean);
    return missing.length > 0 ? [{ ...p, missing: missing.join(" و ") }] : [];
  });

  const checks = [
    {
      ok: SITE_URL != null,
      title: "دامنه",
      text: SITE_URL ? (
        <span dir="ltr">{SITE_URL.replace(/^https?:\/\//, "")}</span>
      ) : (
        "هنوز دامنه‌ای وصل نیست. گوگل بدون دامنه سایت رو ثبت نمی‌کنه. مقدار PUBLIC_DOMAIN باید توی تنظیمات انتشار (گیت‌هاب) وارد بشه."
      ),
    },
    {
      ok: SITE_URL != null,
      title: "نقشه سایت",
      text: SITE_URL ? (
        <>
          {toFa(pages)} صفحه، خودکار به‌روز می‌شه.{" "}
          <a href="/sitemap.xml" target="_blank" dir="ltr" className="underline underline-offset-4">
            sitemap.xml
          </a>
        </>
      ) : (
        `با وصل شدن دامنه، ${toFa(pages)} صفحه خودکار توش می‌آد.`
      ),
    },
    {
      ok: true,
      title: "عنوان، توضیح، قیمت و موجودی",
      text: "برای هر محصول و دسته‌بندی خودکار ساخته می‌شه و با هر تغییر به‌روز می‌شه.",
    },
    {
      ok: googleVerification !== "",
      title: "سرچ کنسول",
      text: googleVerification ? (
        "کد تایید روی سایته. آدرس نقشه سایت رو هم یک بار توی بخش Sitemaps سرچ کنسول وارد کن."
      ) : (
        <>
          کد تایید رو از{" "}
          <a href="https://search.google.com/search-console" target="_blank" rel="noreferrer" className="underline underline-offset-4">
            سرچ کنسول گوگل
          </a>{" "}
          (روش HTML tag) بگیر و توی همین صفحه بذار.
        </>
      ),
    },
  ];

  return (
    <>
      <PageHead title="گوگل" back="/admin/more" />
      <div className="grid items-start gap-x-16 gap-y-9 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-7">
          <section aria-label="وضعیت">
            <SectionTitle>وضعیت</SectionTitle>
            <ul className="pt-2">
              {checks.map(({ ok, title, text }) => (
                <li key={title} className="flex items-start gap-3.5 border-t border-line py-3">
                  <span
                    className={`mt-0.5 flex size-6 flex-none items-center justify-center rounded-full border border-ink text-sm font-extrabold ${ok ? "bg-ink text-white" : ""}`}
                  >
                    {ok ? <Check aria-hidden="true" size={14} strokeWidth={2.8} /> : <span aria-hidden="true">!</span>}
                    <span className="sr-only">{ok ? "انجام شده" : "مونده"}</span>
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold">{title}</div>
                    <div className="text-sm text-ink-mid">{text}</div>
                  </div>
                </li>
              ))}
            </ul>
            <p className="border-t border-line pt-3 text-[13px] text-ink-soft">
              این‌ها راه رو برای گوگل باز می‌کنن. این که هر صفحه کی و با چه رتبه‌ای بیاد رو خود گوگل تصمیم می‌گیره.
            </p>
          </section>

          {weak.length > 0 && (
            <section aria-label="محصولاتی که سخت‌تر پیدا می‌شن">
              <SectionTitle note={`${toFa(weak.length)} محصول`}>محصولاتی که سخت‌تر پیدا می‌شن</SectionTitle>
              <p className="pb-2 text-sm text-ink-soft">این‌ها هم ثبت می‌شن، ولی با عکس و توضیح کامل بیشتر دیده می‌شن.</p>
              <ul>
                {weak.map((p) => (
                  <li key={p.id} className="flex items-center gap-3.5 border-t border-line py-2.5">
                    <Thumb src={p.images[0]?.url ?? null} iconKey={p.category.iconKey} />
                    <div className="min-w-0 flex-1 leading-[1.6]">
                      <div className="font-semibold">{p.name}</div>
                      <div className="text-sm text-ink-mid">{p.missing}</div>
                    </div>
                    <Link href={`/admin/products/${p.id}`} aria-label={`کامل کردن ${p.name}`} className={linkButton}>
                      کامل کردن
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <GoogleForm settings={{ siteTitle, siteDescription, googleVerification }} domain={SITE_URL} />
      </div>
    </>
  );
}
