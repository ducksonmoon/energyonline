"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, Trash2, X } from "lucide-react";
import { createProduct, updateProduct } from "@/app/admin/(dashboard)/products/actions";
import { MoneyInput } from "@/components/admin/MoneyInput";
import { SaveBar } from "@/components/admin/SaveBar";
import {
  areaClass,
  Choice,
  Field,
  fieldClass,
  iconButton,
  inputClass,
  PageHead,
  SectionTitle,
  smallButton,
  SwitchRow,
} from "@/components/admin/ui";
import { useSave } from "@/components/admin/useSave";
import { ProductPhoto } from "@/components/storefront/ProductPhoto";
import { commonSizes } from "@/lib/adminProduct";
import { formatNumber, formatToman, parseNumber, toFa } from "@/lib/format";
import { MIN_DESCRIPTION, productDescription, productTitle } from "@/lib/seo";
import { formatSize, sizeKey, sortBySize } from "@/lib/sizes";

/** `was` is the stock the form was opened with, so that saving adds the difference to whatever is left by then. */
type SizeRow = { size: string; stock: number; was: number | null };
/** Saved photos have an id; new ones carry their file until the form is saved. */
type Photo = { id: string; url: string; file?: File };

type Values = {
  name: string;
  categoryId: string;
  description: string;
  basePrice: number | null;
  discountPrice: number | null;
  flashPrice: number | null;
  isNew: boolean;
  featuredInHero: boolean;
  sizes: SizeRow[];
  photos: Photo[];
};

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MB = 1024 * 1024;
/** Per photo, and for one save together: the server takes no more in one request. */
const MAX_PHOTO = 5 * MB;
const MAX_UPLOAD = 18 * MB;
const RAIL_PLACES = 4;

export function ProductForm({
  productId,
  categories,
  railPicks,
  copiedFrom,
  initial,
}: {
  /** Not there yet for a new product. */
  productId?: string;
  categories: { id: string; label: string; iconKey: string }[];
  /** How many other products are on the rail by hand. */
  railPicks: number;
  copiedFrom?: string;
  initial: Values | null;
}) {
  const router = useRouter();
  const [pending, save] = useSave();
  const [saved] = useState<Values>(
    () =>
      initial ?? {
        name: "",
        categoryId: categories[0]?.id ?? "",
        description: "",
        basePrice: null,
        discountPrice: null,
        flashPrice: null,
        isNew: true,
        featuredInHero: false,
        sizes: [],
        photos: [],
      }
  );
  const [values, setValues] = useState(saved);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [otherSize, setOtherSize] = useState("");
  const change = (next: Partial<Values>) => setValues((v) => ({ ...v, ...next }));

  const previews = useRef<string[]>([]);
  useEffect(() => () => previews.current.forEach((url) => URL.revokeObjectURL(url)), []);

  const { name, categoryId, basePrice, discountPrice, flashPrice, sizes, photos } = values;
  const category = categories.find((c) => c.id === categoryId);
  const iconKey = category?.iconKey ?? "tag";
  const total = sizes.reduce((sum, s) => sum + s.stock, 0);
  const dirty = JSON.stringify(values) !== JSON.stringify(saved) || (copiedFrom != null && !productId);

  const tooHigh = (price: number | null) =>
    price != null && basePrice != null && price >= basePrice ? "باید کمتر از قیمت اصلی باشه" : null;
  const percent = (price: number | null) =>
    price != null && basePrice != null && price < basePrice ? `٪${toFa(Math.round((1 - price / basePrice) * 100))} تخفیف` : null;
  const missing = !name.trim()
    ? "نام محصول خالیه"
    : !categoryId
      ? "اول یک دسته‌بندی بساز"
      : !basePrice
        ? "قیمت اصلی خالیه"
        : tooHigh(discountPrice) || tooHigh(flashPrice)
          ? "قیمت‌های تخفیف باید کمتر از قیمت اصلی باشن"
          : sizes.length === 0
            ? "حداقل یک سایز اضافه کن"
            : null;

  function addPhotos(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    const good = files.filter((f) => PHOTO_TYPES.includes(f.type) && f.size <= MAX_PHOTO);
    const uploading = [...photos.flatMap((p) => p.file ?? []), ...good].reduce((sum, f) => sum + f.size, 0);
    if (uploading > MAX_UPLOAD) {
      setPhotoError("حجم عکس‌ها با هم زیاده. چندتا رو ذخیره کن و بقیه رو بعد اضافه کن");
      return;
    }
    setPhotoError(good.length < files.length ? "عکس باید jpg، png، webp یا gif و کمتر از ۵ مگابایت باشه" : null);
    const added = good.map((file) => {
      const url = URL.createObjectURL(file);
      previews.current.push(url);
      return { id: url, url, file };
    });
    change({ photos: [...photos, ...added] });
  }

  const hasSize = (size: string) => sizes.some((s) => sizeKey(s.size) === sizeKey(size));
  function addSize(size: string) {
    if (!size.trim() || hasSize(size)) return;
    // A size that was taken out and put back is still the saved one.
    const before = saved.sizes.find((s) => sizeKey(s.size) === sizeKey(size));
    change({ sizes: sortBySize([...sizes, before ? { ...before, stock: 0 } : { size: size.trim(), stock: 0, was: null }]) });
  }
  const setStock = (size: string, stock: number) =>
    change({ sizes: sizes.map((s) => (s.size === size ? { ...s, stock: Math.min(9999, Math.max(0, stock)) } : s)) });

  function submit() {
    const form = new FormData();
    form.set("name", name);
    form.set("categoryId", categoryId);
    form.set("description", values.description);
    form.set("basePrice", String(basePrice ?? ""));
    form.set("discountPrice", String(discountPrice ?? ""));
    form.set("flashPrice", String(flashPrice ?? ""));
    if (values.isNew) form.set("isNew", "on");
    if (values.featuredInHero) form.set("featuredInHero", "on");
    form.set("sizes", JSON.stringify(sizes));
    form.set("photos", JSON.stringify(photos.map((p) => (p.file ? null : p.id))));
    for (const { file } of photos) if (file) form.append("images", file);
    save(
      () => (productId ? updateProduct(productId, form) : createProduct(form)),
      productId ? "محصول ذخیره شد" : "محصول به فروشگاه اضافه شد",
      () => router.push("/admin/products")
    );
  }

  const discounted = discountPrice != null && basePrice != null && discountPrice < basePrice;
  const price = (discounted ? discountPrice : basePrice) ?? 0;

  return (
    <>
      <PageHead
        title={productId ? "ویرایش محصول" : "محصول جدید"}
        back="/admin/products"
        note={copiedFrom && <span className="hidden lg:inline">کپی از «{copiedFrom}»، بدون عکس و موجودی</span>}
      />

      <div className="grid items-start gap-x-16 gap-y-9 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="flex min-w-0 flex-col *:border-line *:not-first:border-t *:not-first:pt-6 *:pb-7">
          <section aria-labelledby="photos">
            <SectionTitle id="photos">عکس‌ها</SectionTitle>
            <p className="pb-3 text-sm leading-[1.8] text-ink-soft">
              عکس اول روی کارت و رگال می‌آد. پس‌زمینه سفید بهترین نتیجه رو می‌ده.
            </p>
            <ul className="grid max-w-[560px] grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-2.5">
              {photos.map((photo, i) => (
                <li key={photo.id} className="relative aspect-[3/4] overflow-hidden rounded-shop bg-tile">
                  {photo.file ? (
                    // eslint-disable-next-line @next/next/no-img-element -- a local preview, which next/image cannot load
                    <img src={photo.url} alt={`عکس ${toFa(i + 1)}`} className="photo-blend size-full object-contain p-[7%]" />
                  ) : (
                    <ProductPhoto src={photo.url} alt={`عکس ${toFa(i + 1)}`} iconKey={iconKey} sizes="140px" />
                  )}
                  {i === 0 ? (
                    <span className="absolute bottom-2 right-2 rounded-shop-inner bg-white px-2 text-xs font-semibold leading-6">
                      عکس اصلی
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => change({ photos: [photo, ...photos.filter((p) => p !== photo)] })}
                      aria-label={`عکس ${toFa(i + 1)} بیاد اول`}
                      className="absolute bottom-0 right-0 flex h-11 items-end px-2 pb-2"
                    >
                      <span className="rounded-shop-inner bg-white px-2 text-xs font-semibold leading-6">بیاد اول</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => change({ photos: photos.filter((p) => p !== photo) })}
                    aria-label={`حذف عکس ${toFa(i + 1)}`}
                    className={`absolute left-0 top-0 ${iconButton}`}
                  >
                    <span className="flex size-7 items-center justify-center rounded-shop-inner bg-white">
                      <X aria-hidden="true" size={15} strokeWidth={2} />
                    </span>
                  </button>
                </li>
              ))}
              <li>
                <label className="flex aspect-[3/4] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-shop border border-dashed border-field text-sm font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
                  <Plus aria-hidden="true" size={22} strokeWidth={1.8} />
                  افزودن عکس
                  <input type="file" accept={PHOTO_TYPES.join()} multiple onChange={addPhotos} className="sr-only" />
                </label>
              </li>
            </ul>
            {photoError && (
              <p role="alert" className="pt-2 text-[13px] text-sale">
                {photoError}
              </p>
            )}
          </section>

          <section aria-label="مشخصات" className="flex flex-col gap-4">
            <SectionTitle>مشخصات</SectionTitle>
            <Field label="نام محصول">
              <input
                value={name}
                onChange={(e) => change({ name: e.target.value })}
                placeholder="مثلا هودی زیپ‌دار"
                className={inputClass}
              />
            </Field>
            <Choice
              label="دسته‌بندی"
              value={categoryId}
              onChange={(id) => change({ categoryId: id })}
              options={categories.map((c) => ({ value: c.id, label: c.label }))}
            />
            <Field label="توضیحات" optional hint="جنس، فرم و جزئیات. گوگل هم محصول رو از روی همین متن می‌شناسه.">
              <textarea
                value={values.description}
                onChange={(e) => change({ description: e.target.value })}
                rows={3}
                className={areaClass}
              />
            </Field>
          </section>

          <section aria-label="قیمت" className="flex flex-col gap-4">
            <SectionTitle>قیمت</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="قیمت اصلی">
                <MoneyInput value={basePrice} onChange={(v) => change({ basePrice: v })} />
              </Field>
              <Field label="قیمت با تخفیف" error={tooHigh(discountPrice)} hint={percent(discountPrice)}>
                <MoneyInput
                  value={discountPrice}
                  onChange={(v) => change({ discountPrice: v || null })}
                  invalid={!!tooHigh(discountPrice)}
                  placeholder="بدون تخفیف"
                />
              </Field>
              <Field
                label="قیمت روز ویژه"
                error={tooHigh(flashPrice)}
                hint={percent(flashPrice) ?? "فقط وقتی روز ویژه روشنه"}
              >
                <MoneyInput
                  value={flashPrice}
                  onChange={(v) => change({ flashPrice: v || null })}
                  invalid={!!tooHigh(flashPrice)}
                  placeholder="خارج از روز ویژه"
                />
              </Field>
            </div>
          </section>

          <section id="sizes" aria-label="سایز و موجودی" className="flex scroll-mt-14 flex-col gap-4">
            <SectionTitle note={<span className="text-[15px] text-ink-mid">جمع {toFa(total)} عدد</span>}>سایز و موجودی</SectionTitle>
            {sizes.length === 0 && <p className="text-ink-mid">هنوز سایزی نداره. از دکمه‌های پایین یکی رو اضافه کن.</p>}
            <ul className="max-w-[460px]">
              {sizes.map(({ size, stock }) => (
                <li key={size} className="flex min-h-[60px] items-center gap-3 border-b border-line">
                  <span className={`flex-1 text-[17px] font-bold ${stock === 0 ? "text-ink-soft line-through" : ""}`}>
                    {formatSize(size)}
                  </span>
                  <div className="flex items-center">
                    <Stepper label={`یکی کمتر از ${formatSize(size)}`} disabled={stock === 0} onClick={() => setStock(size, stock - 1)}>
                      <Minus aria-hidden="true" size={16} strokeWidth={2} />
                    </Stepper>
                    <input
                      value={toFa(stock)}
                      onChange={(e) => setStock(size, parseNumber(e.target.value) ?? 0)}
                      onFocus={(e) => e.target.select()}
                      inputMode="numeric"
                      aria-label={`موجودی ${formatSize(size)}`}
                      className="h-11 w-14 bg-transparent text-center text-[17px] font-bold"
                    />
                    <Stepper label={`یکی بیشتر از ${formatSize(size)}`} onClick={() => setStock(size, stock + 1)}>
                      <Plus aria-hidden="true" size={16} strokeWidth={2} />
                    </Stepper>
                  </div>
                  <button
                    type="button"
                    onClick={() => change({ sizes: sizes.filter((s) => s.size !== size) })}
                    aria-label={`حذف سایز ${formatSize(size)}`}
                    className={iconButton}
                  >
                    <Trash2 aria-hidden="true" size={19} strokeWidth={1.8} />
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-2">
              {commonSizes(iconKey)
                .filter((size) => !hasSize(size))
                .map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => addSize(size)}
                    aria-label={`افزودن سایز ${formatSize(size)}`}
                    className={smallButton}
                  >
                    {formatSize(size)} +
                  </button>
                ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addSize(otherSize);
                  setOtherSize("");
                }}
                className="flex gap-2"
              >
                <input
                  value={otherSize}
                  onChange={(e) => setOtherSize(e.target.value)}
                  aria-label="سایز دیگه"
                  placeholder="سایز دیگه"
                  className={`${fieldClass} h-11 max-w-32`}
                />
                {otherSize.trim() && (
                  <button type="submit" disabled={hasSize(otherSize)} className={smallButton}>
                    افزودن
                  </button>
                )}
              </form>
            </div>
          </section>

          <section aria-label="توی گوگل" className="flex flex-col gap-4">
            <div>
              <SectionTitle>توی گوگل</SectionTitle>
              <p className="text-sm leading-[1.8] text-ink-soft">
                {values.description.trim().length < MIN_DESCRIPTION
                  ? "خودکار ساخته می‌شه. با یک توضیح کامل‌تر محصول راحت‌تر پیدا می‌شه."
                  : "خودکار از مشخصات بالا ساخته می‌شه و با تغییر قیمت و موجودی به‌روز می‌شه."}
              </p>
            </div>
            <div className="max-w-[560px] rounded-shop bg-tile px-[18px] py-4">
              <div className="text-lg font-bold">{productTitle({ name: name.trim() || "نام محصول" })} | انرژی</div>
              <div className="text-sm text-ink-mid">
                {productDescription({
                  name,
                  description: values.description.trim(),
                  price,
                  sizes,
                  catLabel: category?.label ?? "",
                })}
              </div>
            </div>
          </section>

          <section aria-label="نمایش در سایت" className="flex flex-col">
            <SectionTitle>نمایش در سایت</SectionTitle>
            <div className="divide-y divide-line *:py-3">
              <SwitchRow
                label="نشان «جدید»"
                note="روی عکس کارت محصول می‌آد."
                checked={values.isNew}
                onChange={(isNew) => change({ isNew })}
              />
              <SwitchRow
                label="رگال صفحه اصلی"
                note={
                  railPicks >= RAIL_PLACES
                    ? `رگال ${toFa(RAIL_PLACES)} جا داره و ${toFa(railPicks)} محصول دیگه هم انتخاب شدن. همه با هم جا نمی‌شن.`
                    : `رگال جای ${toFa(RAIL_PLACES)} محصول موجود داره. جاهای خالی خودکار پر می‌شن.`
                }
                checked={values.featuredInHero}
                onChange={(featuredInHero) => change({ featuredInHero })}
              />
            </div>
          </section>
        </div>

        <aside aria-label="پیش‌نمایش" className="hidden flex-col gap-2.5 lg:sticky lg:top-8 lg:flex">
          <SectionTitle>توی فروشگاه</SectionTitle>
          <div className="relative aspect-[3/4] overflow-hidden rounded-shop bg-tile">
            {photos[0]?.file ? (
              // eslint-disable-next-line @next/next/no-img-element -- a local preview, which next/image cannot load
              <img src={photos[0].url} alt="" className="photo-blend size-full object-contain p-[7%]" />
            ) : (
              <ProductPhoto src={photos[0]?.url ?? null} alt="" iconKey={iconKey} sizes="240px" />
            )}
            {(total === 0 || discounted || values.isNew) && (
              <span
                className={`absolute right-2 top-2 rounded-shop-inner bg-white px-2 py-0.5 text-[13px] font-extrabold ${discounted && total > 0 ? "text-sale" : ""}`}
              >
                {total === 0 ? "ناموجود" : discounted ? percent(discountPrice)?.replace(" تخفیف", "") : "جدید"}
              </span>
            )}
          </div>
          <div className="text-sm leading-[1.7]">
            <div className="font-semibold">{name.trim() || "نام محصول"}</div>
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span>{price > 0 ? formatToman(price) : "قیمت"}</span>
              {discounted && <s className="text-[13px] text-ink-soft">{formatNumber(basePrice)}</s>}
            </div>
            <div className="flex flex-wrap gap-x-2.5 text-[13px]">
              {sizes.map(({ size, stock }) => (
                <span key={size} className={stock === 0 ? "text-ink-soft line-through" : ""}>
                  {formatSize(size)}
                </span>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <SaveBar
        dirty={dirty}
        pending={pending}
        error={dirty ? missing : null}
        idle={productId ? "همه چیز ذخیره‌ست" : ""}
        label={productId ? "ذخیره محصول" : "افزودن به فروشگاه"}
        onCancel={() => router.push("/admin/products")}
        onSave={submit}
      />
    </>
  );
}

function Stepper({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-11 items-center justify-center rounded-shop border border-field bg-white disabled:border-edge disabled:text-ink-soft"
    >
      {children}
    </button>
  );
}
