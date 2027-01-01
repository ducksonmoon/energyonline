"use client";

import { useOptimistic, useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { toast } from "sonner";
import { sellItem, undoSale } from "@/app/admin/(dashboard)/sell/actions";
import { ColorName, FilterTabs, linkButton, PageHead, searchClass, SectionTitle, Thumb } from "@/components/admin/ui";
import type { AdminProduct } from "@/lib/adminProduct";
import { pieceLabel, type ProductColor } from "@/lib/colors";
import { formatNumber, formatToman, toFa } from "@/lib/format";
import { formatWhen } from "@/lib/jalali";
import { formatSize } from "@/lib/sizes";

type SellProduct = AdminProduct & { price: number };
type Sale = {
  id: string;
  productId: string;
  name: string;
  colorId: string | null;
  colorName: string | null;
  size: string;
  price: number;
  at: Date;
  today: boolean;
};
type State = { products: SellProduct[]; sales: Sale[]; today: { count: number; revenue: number } };
type Change = { type: "sell" | "undo"; sale: Sale };

/** A sale on its way to the server has no id of its own yet, so it cannot be taken back. */
const SENDING = "sending";

/** What the screen will look like when the server has done it. */
function apply(state: State, { type, sale }: Change): State {
  const step = type === "sell" ? 1 : -1;
  return {
    products: state.products.map((p) =>
      p.id !== sale.productId
        ? p
        : {
            ...p,
            totalStock: p.totalStock - step,
            colors: p.colors.map((c) =>
              c.id !== sale.colorId
                ? c
                : {
                    ...c,
                    totalStock: c.totalStock - step,
                    sizes: c.sizes.map((s) => (s.size === sale.size ? { ...s, stock: s.stock - step } : s)),
                  }
            ),
          }
    ),
    sales: type === "sell" ? [sale, ...state.sales] : state.sales.filter((s) => s.id !== sale.id),
    today: sale.today
      ? { count: state.today.count + step, revenue: state.today.revenue + step * sale.price }
      : state.today,
  };
}

export function SellScreen({
  categories,
  ...server
}: State & {
  categories: { value: string; label: string }[];
}) {
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [{ products, sales, today }, change] = useOptimistic<State, Change>(server, apply);
  const [, startTransition] = useTransition();
  // These go last. Fixed when the page opens: a row must not jump away under the finger that just emptied it.
  const [soldOut] = useState(() => new Set(server.products.filter((p) => p.totalStock === 0).map((p) => p.id)));

  /** Shows the change at once; the page the action sends back then replaces it with the real numbers. */
  function send(next: Change, action: () => Promise<{ error: string } | { saleId: string } | undefined>) {
    startTransition(async () => {
      change(next);
      try {
        const result = await action();
        if (result && "error" in result) toast.error(result.error);
        else if (result) {
          const sale = { ...next.sale, id: result.saleId };
          toast(`ثبت شد: ${sale.name}، ${pieceLabel(sale.colorName, sale.size)}`, {
            action: { label: "برگردون", onClick: () => undo(sale) },
          });
        } else toast("فروش برگشت");
      } catch (err) {
        unstable_rethrow(err);
        toast.error("ثبت نشد. اینترنت رو چک کن و دوباره بزن");
      }
    });
  }

  function sell(product: SellProduct, color: ProductColor, size: string) {
    const sale = {
      id: `${SENDING}-${crypto.randomUUID()}`,
      productId: product.id,
      name: product.name,
      colorId: color.id,
      colorName: color.name,
      size,
      price: product.price,
      at: new Date(),
      today: true,
    };
    send({ type: "sell", sale }, () => sellItem(product.id, color.id, size));
  }

  const undo = (sale: Sale) => send({ type: "undo", sale }, () => undoSale(sale.id));

  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (p: SellProduct) => {
    const text = [p.name, ...p.colors.map((c) => c.name)].join(" ").toLowerCase();
    return words.every((word) => text.includes(word));
  };
  const shown = products
    .filter((p) => (category === "all" || p.categoryKey === category) && matches(p))
    .sort((a, b) => Number(soldOut.has(a.id)) - Number(soldOut.has(b.id)));
  const used = categories.filter((c) => products.some((p) => p.categoryKey === c.value));

  return (
    <>
      <PageHead title="ثبت فروش" note={<span className="lg:hidden">امروز {toFa(today.count)} فروش</span>} />

      <div className="grid items-start gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-3.5">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="جستجوی محصول"
            placeholder="اسم یا رنگ محصول"
            className={searchClass}
          />
          <FilterTabs
            label="دسته‌بندی"
            value={category}
            onChange={setCategory}
            options={[{ value: "all", label: "همه" }, ...used]}
          />

          {shown.length > 0 ? (
            <ul className="grid gap-x-8 xl:grid-cols-2">
              {shown.map((p) => (
                <li key={p.id} className="flex min-w-0 gap-3.5 border-b border-line py-3.5">
                  <Thumb src={p.image} iconKey={p.iconKey} large />
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="leading-[1.6]">
                      <div className="font-semibold">{p.name}</div>
                      <div className="flex items-baseline gap-2 text-sm">
                        <span className={p.price < p.basePrice ? "text-sale" : ""}>{formatToman(p.price)}</span>
                        {p.price < p.basePrice && (
                          <s className="text-[13px] text-ink-soft">{formatNumber(p.basePrice)}</s>
                        )}
                      </div>
                    </div>
                    {p.colors.map((color) => (
                      <div key={color.id}>
                        {color.name && <ColorName color={color} />}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {color.sizes.map(({ size, stock }) => (
                            <button
                              key={size}
                              type="button"
                              disabled={stock <= 0}
                              onClick={() => sell(p, color, size)}
                              aria-label={`فروش ${p.name}، ${pieceLabel(color.name, size)}، ${stock > 0 ? `${toFa(stock)} عدد مونده` : "تموم شده"}`}
                              className="flex h-[52px] min-w-11 max-w-[120px] flex-auto flex-col items-center justify-center rounded-shop border border-ink bg-white px-1 leading-[1.45] active:bg-highlight disabled:border-edge disabled:text-ink-soft"
                            >
                              <span className={`whitespace-nowrap font-bold ${stock <= 0 ? "line-through" : ""}`}>
                                {formatSize(size)}
                              </span>
                              <span className="text-xs">{stock > 0 ? `${toFa(stock)} عدد` : "تموم"}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-5 text-ink-mid">
              {products.length > 0 ? "چیزی با این انتخاب پیدا نشد." : "هنوز محصولی اضافه نشده."}
            </p>
          )}
        </div>

        <section aria-labelledby="log" className="min-w-0 lg:sticky lg:top-8">
          <div className="mb-[18px] rounded-shop bg-highlight px-[18px] py-3.5">
            <div className="font-semibold">فروش امروز</div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 font-semibold">
              <span className="text-[40px] font-extrabold leading-[1.3]">{toFa(today.count)}</span>
              {formatToman(today.revenue)}
            </div>
          </div>
          <SectionTitle id="log">فروش‌های اخیر</SectionTitle>
          {sales.length > 0 ? (
            <ul className="pt-2">
              {sales.slice(0, 8).map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-2.5 border-t border-line py-1.5">
                  <div className="min-w-0 leading-[1.6]">
                    <div className="text-sm font-semibold">{s.name}</div>
                    <div className="text-[13px] text-ink-soft" suppressHydrationWarning>
                      {pieceLabel(s.colorName, s.size)}، {formatWhen(s.at)}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={s.id.startsWith(SENDING)}
                    onClick={() => undo(s)}
                    aria-label={`برگردوندن فروش ${s.name}، ${pieceLabel(s.colorName, s.size)}`}
                    className={`${linkButton} text-sm`}
                  >
                    برگردون
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="pt-2 text-ink-mid">هنوز فروشی ثبت نشده. روی سایز هر محصول بزن تا فروشش ثبت بشه.</p>
          )}
        </section>
      </div>
    </>
  );
}
