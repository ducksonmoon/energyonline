"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpToLine, Copy, Trash2 } from "lucide-react";
import { deleteProduct, moveProductFirst, takeOffRail } from "@/app/admin/(dashboard)/products/actions";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import {
  cell,
  FilterTabs,
  headCell,
  iconButton,
  linkButton,
  PageHead,
  primaryButton,
  searchClass,
  secondaryButton,
  StockCounts,
  Thumb,
} from "@/components/admin/ui";
import { useSave } from "@/components/admin/useSave";
import { LOW_STOCK, type AdminProduct } from "@/lib/adminProduct";
import { isFlashPrice, isOffer } from "@/lib/derived";
import { formatNumber } from "@/lib/format";

/** `onRail` is whether the homepage's rail holds it now, picked by hand or not. */
type Row = AdminProduct & { onRail: boolean };

const FILTERS = {
  all: { label: "همه", test: () => true },
  low: { label: "رو به اتمام", test: (p: Row) => p.totalStock > 0 && p.totalStock <= LOW_STOCK },
  soldout: { label: "ناموجود", test: (p: Row) => p.totalStock === 0 },
  offer: { label: "تخفیف‌دار", test: (p: Row) => isOffer(p) },
  rail: { label: "روی رگال", test: (p: Row) => p.onRail || p.featured },
};
export type ProductFilter = keyof typeof FILTERS;

const railMark = (p: Row) =>
  p.onRail ? (p.featured ? "روی رگال" : "روی رگال، خودکار") : p.featured && p.totalStock > 0 && "روی رگال جا نشد";

const marks = (p: Row) =>
  [
    p.totalStock === 0 && "ناموجود",
    p.isNew && "جدید",
    railMark(p),
    isFlashPrice(p, true) && "روز ویژه",
  ].filter((m) => m !== false);

export function ProductsList({ products, initialFilter }: { products: Row[]; initialFilter?: ProductFilter }) {
  const [filter, setFilter] = useState<ProductFilter>(
    initialFilter && Object.hasOwn(FILTERS, initialFilter) ? initialFilter : "all"
  );
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [pending, save] = useSave();

  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const rows = products.filter((p) => {
    const text = [p.name, p.catLabel, ...p.colors.map((c) => c.name)].join(" ").toLowerCase();
    return FILTERS[filter].test(p) && words.every((word) => text.includes(word));
  });
  const newProduct = (
    <Link href="/admin/products/new" className={primaryButton}>
      محصول جدید
    </Link>
  );

  function actions(p: Row) {
    return (
      <>
        <button
          type="button"
          onClick={() => save(() => moveProductFirst(p.id), `«${p.name}» اول لیست فروشگاه اومد`)}
          disabled={pending || p.id === products[0].id}
          aria-label={`${p.name} بیاد اول لیست فروشگاه`}
          title="بیاد اول لیست فروشگاه"
          className={iconButton}
        >
          <ArrowUpToLine aria-hidden="true" size={19} strokeWidth={1.8} />
        </button>
        <Link href={`/admin/products/new?from=${p.id}`} aria-label={`کپی ${p.name}`} title="کپی" className={iconButton}>
          <Copy aria-hidden="true" size={19} strokeWidth={1.8} />
        </Link>
        <button
          type="button"
          onClick={() => setDeleting(p)}
          aria-label={`حذف ${p.name}`}
          title="حذف"
          className={iconButton}
        >
          <Trash2 aria-hidden="true" size={19} strokeWidth={1.8} />
        </button>
      </>
    );
  }

  function offRail(p: Row) {
    return (
      <button
        type="button"
        onClick={() => save(() => takeOffRail(p.id), `«${p.name}» از رگال برداشته شد`)}
        disabled={pending}
        aria-label={`برداشتن ${p.name} از رگال`}
        className={linkButton}
      >
        برداشتن از رگال
      </button>
    );
  }

  return (
    <>
      <PageHead title="محصولات">
        <div className="hidden lg:block">{newProduct}</div>
      </PageHead>

      {products.length === 0 ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-ink-mid">هنوز محصولی اضافه نشده.</p>
          {newProduct}
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-7">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="جستجو در محصولات"
              placeholder="اسم، رنگ یا دسته‌بندی"
              className={`${searchClass} lg:flex-1`}
            />
            <FilterTabs
              label="فیلتر محصولات"
              value={filter}
              onChange={setFilter}
              options={Object.entries(FILTERS).map(([value, f]) => ({
                value: value as ProductFilter,
                label: f.label,
                count: products.filter(f.test).length,
              }))}
            />
          </div>

          {filter === "rail" && (
            <p className="max-w-[62ch] text-sm leading-[1.8] text-ink-soft">
              رگال چهار جا داره. جایی که خودت پر نکنی خودکار پر می‌شه. محصولی که از رگال برداری دیگه خودکار برنمی‌گرده.
            </p>
          )}

          {rows.length === 0 && (
            <div className="flex flex-col items-start gap-3">
              <p className="text-ink-mid">محصولی با این انتخاب نیست.</p>
              <button
                type="button"
                onClick={() => {
                  setFilter("all");
                  setSearch("");
                }}
                className={secondaryButton}
              >
                نمایش همه محصولات
              </button>
            </div>
          )}

          {rows.length > 0 && (
            <table className="hidden w-full table-fixed border-separate border-spacing-0 lg:table">
              <thead>
                <tr>
                  <th scope="col" className={`w-[33%] ${headCell}`}>
                    محصول
                  </th>
                  <th scope="col" className={`w-[15%] ${headCell}`}>
                    قیمت (تومان)
                  </th>
                  <th scope="col" className={`w-[22%] ${headCell}`}>
                    سایز و موجودی
                  </th>
                  <th scope="col" className={`w-[10%] ${headCell}`}>
                    نشان
                  </th>
                  <th scope="col" className={`w-[20%] ${headCell}`}>
                    <span className="sr-only">کارها</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id}>
                    <th scope="row" className={`${cell} font-normal`}>
                      <div className="flex items-center gap-3.5">
                        <Thumb src={p.image} iconKey={p.iconKey} />
                        <div className="min-w-0 leading-[1.6]">
                          <Link href={`/admin/products/${p.id}`} className="font-semibold">
                            {p.name}
                          </Link>
                          <div className="text-[13px] text-ink-soft">{p.catLabel}</div>
                        </div>
                      </div>
                    </th>
                    <td className={cell}>
                      <Price product={p} stacked />
                    </td>
                    <td className={cell}>
                      <StockCounts colors={p.colors} />
                    </td>
                    <td className={`${cell} text-[13px]`}>
                      {marks(p).map((m) => (
                        <div key={m}>{m}</div>
                      ))}
                    </td>
                    <td className={`${cell} pl-0`}>
                      <div className="flex items-center justify-end">
                        {filter === "rail" ? (
                          offRail(p)
                        ) : (
                          <>
                            <Link href={`/admin/products/${p.id}`} aria-label={`ویرایش ${p.name}`} className={linkButton}>
                              ویرایش
                            </Link>
                            {actions(p)}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <ul className="-mt-3 lg:hidden">
            {rows.map((p) => (
              <li key={p.id} className="flex gap-3.5 border-b border-line py-3.5">
                <Link href={`/admin/products/${p.id}`} tabIndex={-1} aria-hidden="true">
                  <Thumb src={p.image} iconKey={p.iconKey} large />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col leading-[1.6]">
                  <Link href={`/admin/products/${p.id}`} className="font-semibold">
                    {p.name}
                  </Link>
                  <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
                    <Price product={p} />
                    <span className="text-[13px] text-ink-soft">{marks(p).join("، ")}</span>
                  </div>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2">
                    <StockCounts colors={p.colors} />
                    <div className="-ml-2.5 mr-auto flex">{filter === "rail" ? offRail(p) : actions(p)}</div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="sticky bottom-[calc(72px+env(safe-area-inset-bottom))] z-10 flex flex-col lg:hidden">{newProduct}</div>
        </>
      )}

      {deleting && (
        <ConfirmDialog
          title={`«${deleting.name}» حذف بشه؟`}
          confirm="حذف محصول"
          pending={pending}
          onClose={() => setDeleting(null)}
          onConfirm={() => save(() => deleteProduct(deleting.id), "محصول حذف شد", () => setDeleting(null))}
        >
          عکس‌ها و همه فروش‌های ثبت‌شده‌اش هم از گزارش پاک می‌شن و برگشت نداره. اگه فقط تموم شده، موجودیش رو صفر کن.
        </ConfirmDialog>
      )}
    </>
  );
}

function Price({ product, stacked }: { product: AdminProduct; stacked?: boolean }) {
  if (!isOffer(product)) return <span className={stacked ? "font-semibold" : ""}>{formatNumber(product.basePrice)}</span>;
  return (
    <span className={stacked ? "flex flex-col leading-[1.6]" : "flex items-baseline gap-2"}>
      <span className={`text-sale ${stacked ? "font-semibold" : ""}`}>{formatNumber(product.discountPrice!)}</span>
      <s className="text-[13px] text-ink-soft">{formatNumber(product.basePrice)}</s>
    </span>
  );
}
