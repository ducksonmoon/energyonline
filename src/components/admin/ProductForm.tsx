"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { createProduct, updateProduct } from "@/app/admin/(dashboard)/products/actions";
import { ColorPicker } from "@/components/admin/ColorPicker";
import { MoneyInput } from "@/components/admin/MoneyInput";
import { FormPhoto, PHOTO_TYPES, ProductPhotos, type Photo } from "@/components/admin/ProductPhotos";
import { ProductSizes, type SizeRow } from "@/components/admin/ProductSizes";
import { SaveBar } from "@/components/admin/SaveBar";
import {
  areaClass,
  Choice,
  Field,
  inputClass,
  linkButton,
  PageHead,
  SectionTitle,
  smallButton,
  SwitchRow,
} from "@/components/admin/ui";
import { useSave } from "@/components/admin/useSave";
import { ColorDot } from "@/components/storefront/ColorDot";
import { totalStock } from "@/lib/derived";
import { formatNumber, formatToman, toFa } from "@/lib/format";
import { MIN_DESCRIPTION, productDescription, productTitle } from "@/lib/seo";
import { shrinkPhoto } from "@/lib/shrinkPhoto";
import { formatSize, mergeSizes } from "@/lib/sizes";

/** A color with its photos and stock. A product that comes in one color is one of these without a name. */
type ColorRow = {
  key: string;
  /** What it is saved as: a color's id, PLAIN for a product without colors, null when it is new. */
  from: string | null;
  name: string;
  hex: string | null;
  sizes: SizeRow[];
  photos: Photo[];
};

type Rail = "auto" | "on" | "off";

type Values = {
  name: string;
  categoryId: string;
  description: string;
  basePrice: number | null;
  discountPrice: number | null;
  flashPrice: number | null;
  isNew: boolean;
  rail: Rail;
  colors: ColorRow[];
};

/** What a pattern's dot is made of. A new photo is a local file, which next/image cannot load. */
const dotPhoto = ({ photos: [first] }: ColorRow) => (first?.file ? null : first?.url);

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
        rail: "auto",
        colors: [{ key: "first", from: null, name: "", hex: null, sizes: [], photos: [] }],
      }
  );
  const [values, setValues] = useState(saved);
  const change = (next: Partial<Values>) => setValues((v) => ({ ...v, ...next }));

  const { name, categoryId, basePrice, discountPrice, flashPrice, colors } = values;
  const category = categories.find((c) => c.id === categoryId);
  const iconKey = category?.iconKey ?? "tag";
  const sizes = mergeSizes(colors.map((c) => c.sizes));
  const total = totalStock(sizes);
  const dirty = JSON.stringify(values) !== JSON.stringify(saved) || (copiedFrom != null && !productId);

  /** Asked for in the form, before there is a name to tell it from. */
  const [wantsColors, setWantsColors] = useState(false);
  const colored = wantsColors || colors.length > 1 || colors[0].name !== "";
  const [openKey, setOpenKey] = useState(colors[0].key);
  const color = colors.find((c) => c.key === openKey) ?? colors[0];
  const [renaming, setRenaming] = useState(false);

  const editColor = (key: string, next: (c: ColorRow) => Partial<ColorRow>) =>
    setValues((v) => ({ ...v, colors: v.colors.map((c) => (c.key === key ? { ...c, ...next(c) } : c)) }));
  function openColor(key: string) {
    setOpenKey(key);
    setRenaming(false);
    setPhotoError(null);
  }
  function addColor() {
    const key = crypto.randomUUID();
    // The same sizes, still to be counted, are what a second color almost always has.
    const same = color.sizes.map(({ size }) => ({ size, stock: 0, was: null }));
    change({ colors: [...colors, { key, from: null, name: "", hex: null, sizes: same, photos: [] }] });
    openColor(key);
  }
  function removeColor() {
    const rest = colors.filter((c) => c !== color);
    change({ colors: rest });
    openColor(rest[0].key);
    setWantsColors(true);
  }

  const [preparing, setPreparing] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const previews = useRef<string[]>([]);
  useEffect(() => () => previews.current.forEach((url) => URL.revokeObjectURL(url)), []);

  async function addPhotos(key: string, files: File[]) {
    setPhotoError(null);
    setPreparing(true);
    const added: Photo[] = [];
    // One after the other: several large photos open at once can be too much for a phone.
    for (const original of files) {
      if (!PHOTO_TYPES.includes(original.type)) continue;
      const file = await shrinkPhoto(original);
      if (file.size > MAX_PHOTO) continue;
      const url = URL.createObjectURL(file);
      previews.current.push(url);
      added.push({ id: url, url, file });
    }
    setPreparing(false);
    if (added.length < files.length) setPhotoError("عکس باید jpg، png، webp یا gif و کمتر از ۵ مگابایت باشه");
    editColor(key, (c) => ({ photos: [...c.photos, ...added] }));
  }

  const tooHigh = (price: number | null) =>
    price != null && basePrice != null && price >= basePrice ? "باید کمتر از قیمت اصلی باشه" : null;
  const percent = (price: number | null) =>
    price != null && basePrice != null && price < basePrice ? `٪${toFa(Math.round((1 - price / basePrice) * 100))} تخفیف` : null;
  const newFiles = colors.flatMap((c) => c.photos.flatMap((p) => p.file ?? []));
  const withoutSize = colors.find((c) => c.sizes.length === 0);
  const missing = !name.trim()
    ? "نام محصول خالیه"
    : !categoryId
      ? "اول یک دسته‌بندی بساز"
      : !basePrice
        ? "قیمت اصلی خالیه"
        : tooHigh(discountPrice) || tooHigh(flashPrice)
          ? "قیمت‌های تخفیف باید کمتر از قیمت اصلی باشن"
          : colors.length > 1 && colors.some((c) => !c.name)
            ? "یکی از رنگ‌ها هنوز انتخاب نشده"
            : withoutSize
              ? `${withoutSize.name ? `برای ${withoutSize.name} ` : ""}حداقل یک سایز اضافه کن`
              : newFiles.reduce((sum, f) => sum + f.size, 0) > MAX_UPLOAD
                ? "عکس‌های جدید با هم زیادن. چندتا رو بردار، ذخیره کن و بعد بقیه رو اضافه کن"
                : null;

  function submit() {
    const form = new FormData();
    form.set("name", name);
    form.set("categoryId", categoryId);
    form.set("description", values.description);
    form.set("basePrice", String(basePrice ?? ""));
    form.set("discountPrice", String(discountPrice ?? ""));
    form.set("flashPrice", String(flashPrice ?? ""));
    if (values.isNew) form.set("isNew", "on");
    form.set("rail", values.rail);
    form.set(
      "colors",
      JSON.stringify(
        colors.map(({ from, name, hex, sizes, photos }) => ({
          from,
          name,
          hex,
          sizes,
          photos: photos.map((p) => (p.file ? null : p.id)),
        }))
      )
    );
    for (const file of newFiles) form.append("images", file);
    save(
      () => (productId ? updateProduct(productId, form) : createProduct(form)),
      productId ? "محصول ذخیره شد" : "محصول به فروشگاه اضافه شد",
      () => router.push("/admin/products")
    );
  }

  const discounted = discountPrice != null && basePrice != null && discountPrice < basePrice;
  const price = (discounted ? discountPrice : basePrice) ?? 0;

  const photoFields = (
    <ProductPhotos
      photos={color.photos}
      iconKey={iconKey}
      busy={preparing}
      error={photoError}
      onAdd={(files) => addPhotos(color.key, files)}
      onChange={(photos) => editColor(color.key, () => ({ photos }))}
    />
  );
  const sizeFields = (
    <ProductSizes
      key={color.key}
      sizes={color.sizes}
      saved={saved.colors.find((c) => c.key === color.key)?.sizes ?? []}
      iconKey={iconKey}
      onChange={(next) => editColor(color.key, () => ({ sizes: next }))}
    />
  );

  return (
    <>
      <PageHead
        title={productId ? "ویرایش محصول" : "محصول جدید"}
        back="/admin/products"
        note={copiedFrom && <span className="hidden lg:inline">کپی از «{copiedFrom}»، بدون عکس و موجودی</span>}
      />

      <div className="grid items-start gap-x-16 gap-y-9 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="flex min-w-0 flex-col *:border-line *:not-first:border-t *:not-first:pt-6 *:pb-7">
          {colored ? (
            <section aria-labelledby="colors" className="flex flex-col gap-5">
              <div>
                <SectionTitle id="colors">رنگ‌ها</SectionTitle>
                <p className="text-sm leading-[1.8] text-ink-soft">
                  هر رنگ عکس و موجودی خودش رو داره. فروشگاه رنگ اول رو نشون می‌ده و اگه تموم شده باشه، رنگ بعدی رو.
                </p>
              </div>
              <div role="group" aria-label="رنگ‌های محصول" className="flex flex-wrap gap-2">
                {colors.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    aria-pressed={c === color}
                    onClick={() => openColor(c.key)}
                    className={`flex h-11 items-center gap-2 whitespace-nowrap rounded-shop border px-3 ${
                      c === color ? "border-ink bg-highlight font-bold" : "border-edge bg-white"
                    }`}
                  >
                    <ColorDot hex={c.hex} photo={dotPhoto(c)} size={18} />
                    {c.name || "انتخاب رنگ"}
                    <span className="text-[13px] font-normal text-ink-mid">{toFa(totalStock(c.sizes))} عدد</span>
                  </button>
                ))}
                {colors.every((c) => c.name) && (
                  <button type="button" onClick={addColor} className={`flex items-center gap-1.5 ${smallButton}`}>
                    <Plus aria-hidden="true" size={17} strokeWidth={2} />
                    رنگ دیگه
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-x-4">
                  <h3 className="text-[17px] font-bold">
                    {color.name || (color.photos.length > 0 || color.from ? "رنگ این عکس‌ها و موجودی چیه؟" : "چه رنگی؟")}
                  </h3>
                  <div className="-mx-1.5 flex flex-wrap">
                    {color.name && (
                      <button type="button" onClick={() => setRenaming(!renaming)} className={linkButton}>
                        {renaming ? "بستن" : "عوض کردن رنگ"}
                      </button>
                    )}
                    {color !== colors[0] && (
                      <button
                        type="button"
                        onClick={() => change({ colors: [color, ...colors.filter((c) => c !== color)] })}
                        className={linkButton}
                      >
                        بیاد اول
                      </button>
                    )}
                    {colors.length > 1 ? (
                      <button type="button" onClick={removeColor} className={linkButton}>
                        حذف این رنگ
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          editColor(color.key, () => ({ name: "", hex: null }));
                          openColor(color.key);
                          setWantsColors(false);
                        }}
                        className={linkButton}
                      >
                        فقط یک رنگ داره
                      </button>
                    )}
                  </div>
                </div>
                {(renaming || !color.name) && (
                  <ColorPicker
                    key={color.key}
                    value={color}
                    taken={colors.flatMap((c) => (c !== color && c.name ? c.name : []))}
                    onPick={({ name, hex }) => {
                      editColor(color.key, () => ({ name, hex }));
                      setRenaming(false);
                    }}
                  />
                )}
              </div>

              <div className="flex flex-col gap-3">
                <h3 className="text-[17px] font-bold">عکس‌ها{color.name && `ی ${color.name}`}</h3>
                {color.photos.length === 0 && colors.some((c) => c.photos.length > 0) && (
                  <p className="text-sm leading-[1.8] text-ink-soft">
                    تا وقتی عکس نداره، عکس رنگ دیگه نشون داده می‌شه و زیرش نوشته می‌شه مال کدوم رنگه.
                  </p>
                )}
                {photoFields}
              </div>

              <div id="sizes" className="flex scroll-mt-14 flex-col gap-3">
                <h3 className="text-[17px] font-bold">سایز و موجودی {color.name}</h3>
                {sizeFields}
              </div>
            </section>
          ) : (
            <section aria-labelledby="photos">
              <SectionTitle id="photos">عکس‌ها</SectionTitle>
              <p className="pb-3 text-sm leading-[1.8] text-ink-soft">
                عکس اول روی کارت و رگال می‌آد. پس‌زمینه سفید بهترین نتیجه رو می‌ده.
              </p>
              {photoFields}
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 pt-4">
                <button type="button" onClick={() => setWantsColors(true)} className={smallButton}>
                  چند رنگ داره
                </button>
                <span className="text-[13px] text-ink-soft">هر رنگ عکس و موجودی خودش رو می‌گیره.</span>
              </div>
            </section>
          )}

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

          {!colored && (
            <section id="sizes" aria-label="سایز و موجودی" className="flex scroll-mt-14 flex-col gap-4">
              <SectionTitle note={<span className="text-[15px] text-ink-mid">جمع {toFa(total)} عدد</span>}>سایز و موجودی</SectionTitle>
              {sizeFields}
            </section>
          )}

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
                  colors: colors.map((c) => ({ name: c.name, totalStock: totalStock(c.sizes) })),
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
              <div>
                <Choice<Rail>
                  label="رگال صفحه اصلی"
                  value={values.rail}
                  onChange={(rail) => change({ rail })}
                  options={[
                    { value: "auto", label: "خودکار" },
                    { value: "on", label: "همیشه باشه" },
                    { value: "off", label: "نباشه" },
                  ]}
                />
                <p className="pt-1.5 text-[13px] text-ink-soft">
                  {values.rail === "off"
                    ? "روی رگال نمی‌آد، خودکار هم نه."
                    : values.rail === "auto"
                      ? `رگال جای ${toFa(RAIL_PLACES)} محصول موجود داره. اگه جا خالی باشه، این هم ممکنه بیاد.`
                      : railPicks >= RAIL_PLACES
                        ? `رگال ${toFa(RAIL_PLACES)} جا داره و ${toFa(railPicks)} محصول دیگه هم انتخاب شدن. همه با هم جا نمی‌شن.`
                        : "تا وقتی موجوده روی رگال می‌مونه."}
                </p>
              </div>
            </div>
          </section>
        </div>

        <aside aria-label="پیش‌نمایش" className="hidden flex-col gap-2.5 lg:sticky lg:top-8 lg:flex">
          <SectionTitle>توی فروشگاه</SectionTitle>
          <div className="relative aspect-[3/4] overflow-hidden rounded-shop bg-tile">
            <FormPhoto
              photo={colors.find((c) => c.photos.length > 0)?.photos[0]}
              alt=""
              iconKey={iconKey}
              sizes="240px"
            />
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
            {colors.length > 1 && (
              <div className="flex gap-1.5 py-1">
                {colors.map((c) => (
                  <ColorDot key={c.key} hex={c.hex} photo={dotPhoto(c)} faded={totalStock(c.sizes) === 0} />
                ))}
              </div>
            )}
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
        pending={pending || preparing}
        error={dirty ? missing : null}
        idle={productId ? "همه چیز ذخیره‌ست" : ""}
        label={productId ? "ذخیره محصول" : "افزودن به فروشگاه"}
        onCancel={() => router.push("/admin/products")}
        onSave={submit}
      />
    </>
  );
}
