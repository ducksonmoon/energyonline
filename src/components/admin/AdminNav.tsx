"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartNoAxesColumn, House, Menu, Plus, Shirt, type LucideIcon } from "lucide-react";
import { logout } from "@/app/admin/(dashboard)/actions";
import { toFa } from "@/lib/format";

export type NavCounts = { products: number; discounts: number; specialDay: number };
type NavItem = { href: string; label: string; count?: keyof NavCounts };

const OVERVIEW: NavItem = { href: "/admin", label: "نمای کلی" };
const SELL: NavItem = { href: "/admin/sell", label: "ثبت فروش" };
const REPORTS: NavItem = { href: "/admin/reports", label: "گزارش فروش" };
const PRODUCTS: NavItem = { href: "/admin/products", label: "محصولات", count: "products" };
/** Reached from "بیشتر" on a phone. */
const CATALOG: NavItem[] = [
  { href: "/admin/categories", label: "دسته‌بندی‌ها" },
  { href: "/admin/discounts", label: "تخفیف‌ها", count: "discounts" },
  { href: "/admin/special-offer", label: "روز ویژه" },
];
const SITE: NavItem[] = [
  { href: "/admin/texts", label: "متن‌های سایت" },
  { href: "/admin/google", label: "گوگل" },
  { href: "/admin/employees", label: "کارکنان" },
  { href: "/admin/settings", label: "تنظیمات" },
];

const GROUPS = [[OVERVIEW, REPORTS], [PRODUCTS, ...CATALOG], SITE];

const TABS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/admin", label: "خانه", icon: House },
  { href: "/admin/products", label: "محصولات", icon: Shirt },
  { href: "/admin/sell", label: "فروش", icon: Plus },
  { href: "/admin/reports", label: "گزارش", icon: ChartNoAxesColumn },
  { href: "/admin/more", label: "بیشتر", icon: Menu },
];

const isActive = (href: string, pathname: string) =>
  href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

const count = (item: NavItem, counts: NavCounts) => (item.count && counts[item.count] ? toFa(counts[item.count]) : null);

/** The menu beside the page on a wide screen. */
export function AdminSidebar({ username, counts }: { username: string; counts: NavCounts }) {
  const pathname = usePathname();
  const selling = isActive(SELL.href, pathname);
  const quiet = "flex min-h-11 w-full items-center justify-between text-ink-mid";

  return (
    <aside className="hidden w-[232px] flex-none border-l border-line lg:block">
      <div className="sticky top-0 flex max-h-dvh flex-col gap-[22px] overflow-y-auto px-6 py-[26px]">
        <Link href="/admin" aria-label="نمای کلی" className="flex h-11 flex-none items-center">
          <Image src="/brand/energie-logo-dark.png" alt="انرژی" width={1984} height={321} sizes="160px" className="h-[22px] w-auto" />
        </Link>
        <Link
          href={SELL.href}
          aria-current={selling ? "page" : undefined}
          className={`flex h-12 flex-none items-center justify-center rounded-shop font-bold ${selling ? "bg-highlight" : "bg-ink text-white"}`}
        >
          {SELL.label}
        </Link>
        <nav aria-label="بخش‌های پنل" className="flex flex-col gap-[18px]">
          {GROUPS.map((group) => (
            <div key={group[0].href} className="flex flex-col border-t border-line pt-3">
              {group.map((item) => {
                const active = isActive(item.href, pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className="flex min-h-11 items-center justify-between gap-2"
                  >
                    <span className={`border-b-2 leading-[1.75] ${active ? "border-ink font-extrabold" : "border-transparent"}`}>
                      {item.label}
                    </span>
                    <span className="text-[13px] font-semibold text-ink-soft">{count(item, counts)}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="border-t border-line pt-3">
          <a href="/" target="_blank" className={quiet}>
            مشاهده فروشگاه
          </a>
          <form action={logout}>
            <button type="submit" className={quiet}>
              خروج
              <span dir="ltr" className="text-[13px] text-ink-soft">
                {username}
              </span>
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}

/** The five places at the bottom of a phone. Every other page has a way back instead. */
export function AdminTabs() {
  const pathname = usePathname();
  if (!TABS.some((t) => t.href === pathname)) return null;

  return (
    <>
      <div className="h-[calc(64px+env(safe-area-inset-bottom))] lg:hidden" />
      <nav
        aria-label="بخش‌های اصلی"
        className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = href === pathname;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 border-t-2 text-xs ${active ? "border-ink font-extrabold" : "border-transparent text-ink-mid"}`}
            >
              <Icon aria-hidden="true" size={22} strokeWidth={active ? 2.2 : 1.7} />
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

/** Everything that has no place in the phone's bottom bar. */
export function MoreMenu({ username, counts }: { username: string; counts: NavCounts }) {
  const row = "flex min-h-[60px] w-full items-center justify-between gap-3 border-b border-line text-base font-semibold";
  const note = "text-sm font-normal text-ink-soft";
  return (
    <nav aria-label="بخش‌های دیگر" className="-mt-6 flex max-w-[560px] flex-col lg:mt-0">
      {[...CATALOG, ...SITE].map((item) => (
        <Link key={item.href} href={item.href} className={row}>
          {item.label}
          <span className={note}>{count(item, counts)}</span>
        </Link>
      ))}
      <a href="/" target="_blank" className={row}>
        مشاهده فروشگاه
      </a>
      <form action={logout}>
        <button type="submit" className={row}>
          خروج
          <span dir="ltr" className={note}>
            {username}
          </span>
        </button>
      </form>
    </nav>
  );
}
