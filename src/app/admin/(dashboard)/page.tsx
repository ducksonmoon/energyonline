import Image from "next/image";
import Link from "next/link";
import { SiteSwitches } from "@/components/admin/SiteSwitches";
import { Figures, linkButton, PageHead, SectionTitle, StockCounts, Thumb } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { formatToman, toFa } from "@/lib/format";
import { formatFullDate } from "@/lib/jalali";
import { getNavCounts, getTodaySales, getWeekSales } from "@/lib/queries";
import { LOW_STOCK } from "@/lib/adminProduct";
import { pickRail } from "@/lib/shop";
import { getShop } from "@/lib/shopData";

export default async function AdminOverviewPage() {
  await requireAdmin();
  const [{ settings, products }, today, week, counts] = await Promise.all([
    getShop(),
    getTodaySales(),
    getWeekSales(),
    getNavCounts(),
  ]);

  const low = products.filter((p) => p.totalStock <= LOW_STOCK).sort((a, b) => a.totalStock - b.totalStock);
  const soldOut = low.filter((p) => p.totalStock === 0).length;
  const rail = pickRail(products, []);

  return (
    <>
      <PageHead title="نمای کلی" note={formatFullDate(new Date())} />

      <Figures
        items={[
          { label: "فروش امروز", value: today.count, note: formatToman(today.revenue), href: "/admin/sell" },
          { label: "۷ روز اخیر", value: week.count, note: formatToman(week.revenue), href: "/admin/reports" },
          {
            label: "تخفیف فعال",
            value: counts.discounts,
            note: `از ${toFa(products.length)} محصول`,
            href: "/admin/products?show=offer",
          },
          {
            label: "ناموجود",
            value: soldOut,
            note: `${toFa(low.length - soldOut)} محصول رو به اتمام`,
            href: "/admin/products?show=soldout",
          },
        ]}
      />

      <div className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section aria-labelledby="low">
          <div className="pb-2.5">
            <SectionTitle id="low" note={`${toFa(LOW_STOCK)} عدد یا کمتر`}>
              رو به اتمام و ناموجود
            </SectionTitle>
          </div>
          {low.length > 0 ? (
            <ul>
              {low.map((p) => (
                <li key={p.id} className="flex items-center gap-3.5 border-t border-line py-3">
                  <Thumb src={p.image} iconKey={p.iconKey} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">{p.name}</div>
                    <StockCounts colors={p.colors} />
                  </div>
                  <Link href={`/admin/products/${p.id}#sizes`} aria-label={`موجودی ${p.name}`} className={linkButton}>
                    موجودی
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="border-t border-line py-5 text-ink-mid">
              {products.length > 0 ? "همه محصولات به اندازه کافی موجودن." : "هنوز محصولی اضافه نشده."}
            </p>
          )}
        </section>

        <section aria-labelledby="site">
          <div className="pb-2.5">
            <SectionTitle id="site">الان روی سایت</SectionTitle>
          </div>
          <div className="rounded-shop bg-tile px-4 pb-2.5 pt-3.5">
            {rail.length > 0 && (
              <div className="relative flex justify-between gap-1.5 pt-5">
                <span aria-hidden="true" className="absolute inset-x-0 top-1 h-1 rounded-full bg-ink" />
                {rail.map((p) => (
                  <Link
                    key={p.id}
                    href={`/admin/products/${p.id}`}
                    aria-label={p.name}
                    className="relative block h-[122px] min-w-0 max-w-[25%] flex-1"
                  >
                    {p.image ? (
                      <Image
                        src={p.image}
                        alt=""
                        fill
                        sizes="110px"
                        className="photo-blend object-contain object-top"
                      />
                    ) : (
                      <Thumb src={null} iconKey={p.iconKey} large />
                    )}
                  </Link>
                ))}
              </div>
            )}
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold">رگال صفحه اصلی</span>
              <Link href="/admin/products?show=rail" className={linkButton}>
                عوض کردن
              </Link>
            </div>
          </div>
          <SiteSwitches
            orders={!settings.salesPaused}
            specialDay={{
              on: settings.flashSaleEnabled,
              endsAt: settings.flashSaleEndsAt,
              products: counts.specialDay,
            }}
            countdown={{ on: settings.showCountdown, endsAt: settings.discountEndsAt }}
          />
        </section>
      </div>
    </>
  );
}
