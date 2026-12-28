"use client";

import { useState } from "react";
import { MoneyInput } from "@/components/admin/MoneyInput";
import { cell, headCell, linkButton, SectionTitle, smallButton, Thumb } from "@/components/admin/ui";
import { percentOff, type AdminProduct } from "@/lib/adminProduct";
import { formatNumber, toFa } from "@/lib/format";

/** The prices that were changed, by product. */
export type PriceDrafts = Record<string, number | null>;
type Field = "discountPrice" | "flashPrice";

/** The first thing that keeps the changed prices from being saved. */
export function priceError(products: AdminProduct[], drafts: PriceDrafts): string | null {
  const wrong = products.find((p) => drafts[p.id] != null && drafts[p.id]! >= p.basePrice);
  return wrong ? `قیمت «${wrong.name}» باید کمتر از قیمت اصلیش باشه` : null;
}

/** Only what really differs from what is saved. */
export function priceChanges(products: AdminProduct[], field: Field, drafts: PriceDrafts) {
  return products
    .filter((p) => p.id in drafts && drafts[p.id] !== p[field])
    .map((p) => ({ id: p.id, price: drafts[p.id] }));
}

/** One lower price per product, typed in or as a percentage for several at once. */
export function PriceTable({
  title,
  column,
  placeholder,
  percents,
  products,
  field,
  drafts,
  onChange,
}: {
  title: string;
  column: string;
  placeholder: string;
  percents: number[];
  products: AdminProduct[];
  field: Field;
  drafts: PriceDrafts;
  onChange: (drafts: PriceDrafts) => void;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const chosen = products.filter((p) => picked.includes(p.id));

  function applyToChosen(price: (p: AdminProduct) => number | null) {
    onChange({ ...drafts, ...Object.fromEntries(chosen.map((p) => [p.id, price(p)])) });
    setPicked([]);
  }

  if (products.length === 0) return <p className="text-ink-mid">هنوز محصولی اضافه نشده.</p>;

  const checkbox = "size-5 flex-none cursor-pointer accent-ink";
  const rows = products.map((p) => {
    const price = p.id in drafts ? drafts[p.id] : p[field];
    const invalid = price != null && price >= p.basePrice;
    return {
      ...p,
      checked: picked.includes(p.id),
      toggle: () => setPicked((ids) => (ids.includes(p.id) ? ids.filter((id) => id !== p.id) : [...ids, p.id])),
      percent: price != null && !invalid ? `٪${toFa(Math.round((1 - price / p.basePrice) * 100))}` : "",
      input: (
        <MoneyInput
          value={price}
          onChange={(value) => onChange({ ...drafts, [p.id]: value || null })}
          invalid={invalid}
          placeholder={placeholder}
          aria-label={`${column} ${p.name}`}
        />
      ),
    };
  });

  return (
    <section aria-label={title} className="flex flex-col gap-1.5">
      <SectionTitle>{title}</SectionTitle>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pb-2.5">
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 pl-3">
          <input
            type="checkbox"
            checked={chosen.length === products.length}
            onChange={(e) => setPicked(e.target.checked ? products.map((p) => p.id) : [])}
            className={checkbox}
          />
          {chosen.length > 0 ? `${toFa(chosen.length)} محصول انتخاب شده` : "انتخاب همه"}
        </label>
        <div className="flex flex-wrap gap-2">
          {percents.map((percent) => (
            <button
              key={percent}
              type="button"
              disabled={chosen.length === 0}
              aria-label={`${toFa(percent)} درصد تخفیف برای انتخاب‌شده‌ها`}
              onClick={() => applyToChosen((p) => percentOff(p.basePrice, percent))}
              className={smallButton}
            >
              ٪{toFa(percent)}
            </button>
          ))}
          <button
            type="button"
            disabled={chosen.length === 0}
            onClick={() => applyToChosen(() => null)}
            className={linkButton}
          >
            بدون تخفیف
          </button>
        </div>
      </div>

      <table className="hidden w-full table-fixed border-separate border-spacing-0 lg:table">
        <thead>
          <tr>
            <th scope="col" className={`w-[6%] ${headCell}`}>
              <span className="sr-only">انتخاب</span>
            </th>
            <th scope="col" className={`w-[40%] ${headCell}`}>
              محصول
            </th>
            <th scope="col" className={`w-[18%] ${headCell}`}>
              قیمت اصلی
            </th>
            <th scope="col" className={`w-[24%] ${headCell}`}>
              {column}
            </th>
            <th scope="col" className={`w-[12%] ${headCell}`}>
              درصد
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.id}>
              <td className={cell}>
                <label className="flex size-11 cursor-pointer items-center">
                  <input type="checkbox" checked={p.checked} onChange={p.toggle} aria-label={p.name} className={checkbox} />
                </label>
              </td>
              <th scope="row" className={`${cell} font-semibold`}>
                <div className="flex items-center gap-3.5 leading-[1.6]">
                  <Thumb src={p.image} iconKey={p.iconKey} />
                  {p.name}
                </div>
              </th>
              <td className={cell}>{formatNumber(p.basePrice)}</td>
              <td className={cell}>{p.input}</td>
              <td className={`${cell} font-extrabold text-sale`}>{p.percent}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="lg:hidden">
        {rows.map((p) => (
          <li key={p.id} className="flex flex-col gap-2.5 border-t border-line py-3">
            <label className="flex min-h-11 cursor-pointer items-center gap-3">
              <input type="checkbox" checked={p.checked} onChange={p.toggle} className={checkbox} />
              <Thumb src={p.image} iconKey={p.iconKey} />
              <span className="min-w-0 flex-1 leading-[1.6]">
                <span className="block font-semibold">{p.name}</span>
                <span className="text-sm text-ink-mid">{formatNumber(p.basePrice)} تومان</span>
              </span>
            </label>
            <div className="grid grid-cols-[1fr_48px] items-center gap-3">
              {p.input}
              <span className="font-extrabold text-sale">{p.percent}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
