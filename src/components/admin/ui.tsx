import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ColorDot } from "@/components/storefront/ColorDot";
import { ProductPhoto } from "@/components/storefront/ProductPhoto";
import type { ProductColor } from "@/lib/colors";
import { toFa } from "@/lib/format";
import { formatSize } from "@/lib/sizes";

const button = "inline-flex h-12 items-center justify-center whitespace-nowrap rounded-shop px-[22px] font-bold";
export const primaryButton = `${button} bg-ink text-white disabled:bg-line disabled:text-ink-mid`;
export const secondaryButton = `${button} border border-ink bg-white disabled:border-edge disabled:text-ink-soft`;
/** For an action beside other things, such as "ویرایش" in a list. */
export const linkButton =
  "inline-flex min-h-11 flex-none items-center whitespace-nowrap px-1.5 font-semibold underline underline-offset-[5px] disabled:text-ink-soft";
export const iconButton = "flex size-11 flex-none items-center justify-center disabled:text-edge";
export const smallButton =
  "h-11 whitespace-nowrap rounded-shop border border-field bg-white px-3.5 font-semibold disabled:border-edge disabled:text-ink-soft";
/** A text field without its height. */
export const fieldClass =
  "w-full min-w-0 rounded-shop border border-field bg-white px-3.5 text-base placeholder:text-ink-soft aria-invalid:border-sale";
export const inputClass = `${fieldClass} h-12`;
export const selectClass = `${inputClass} select-arrow`;
/** Text areas grow with their text. */
export const lineAreaClass = `${fieldClass} field-sizing-content min-h-12 resize-none py-2.5 leading-[1.6]`;
export const areaClass = `${fieldClass} field-sizing-content min-h-[76px] resize-y py-2.5 leading-[1.8]`;
export const searchClass =
  "h-12 w-full min-w-0 rounded-shop bg-tile px-3.5 text-base placeholder:text-ink-soft";
export const headCell = "border-b border-ink py-2.5 pl-4 text-right text-[13px] font-semibold text-ink-mid";
export const cell = "border-b border-line py-2.5 pl-4 text-right align-middle";

/** The page's title: a sticky bar on a phone, a plain heading beside the menu on a wide screen. */
export function PageHead({
  title,
  back,
  note,
  children,
}: {
  title: string;
  /** Pages that are not in the phone's bottom bar lead back to the one they were opened from. */
  back?: string;
  note?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-20 -mx-4 flex h-14 items-center gap-1 border-b border-line bg-white px-4 lg:static lg:mx-0 lg:h-auto lg:min-h-12 lg:gap-6 lg:border-0 lg:px-0">
      {back && (
        <Link href={back} aria-label="برگشت" className={`${iconButton} -mr-3 lg:hidden`}>
          <ChevronRight aria-hidden="true" size={24} strokeWidth={1.8} />
        </Link>
      )}
      <h1 className="min-w-0 flex-1 truncate text-lg font-extrabold leading-[1.6] lg:text-[28px] lg:leading-normal">
        {title}
      </h1>
      {note && <span className="whitespace-nowrap text-[13px] text-ink-soft lg:text-[15px]">{note}</span>}
      {children}
    </header>
  );
}

export function SectionTitle({ id, children, note }: { id?: string; children: ReactNode; note?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
      <h2 id={id} className="text-[19px] font-extrabold leading-[1.6]">
        {children}
      </h2>
      {note && <span className="text-[13px] text-ink-soft">{note}</span>}
    </div>
  );
}

/** One block of a settings page: what it is about on one side, its fields on the other. */
export function SettingsRow({ title, help, children }: { title: string; help?: ReactNode; children: ReactNode }) {
  return (
    <section
      aria-label={title}
      className="flex flex-col gap-4 border-t border-line py-7 lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-14"
    >
      <div>
        <h2 className="text-[19px] font-extrabold leading-[1.6]">{title}</h2>
        {help && <p className="text-sm leading-[1.8] text-ink-soft">{help}</p>}
      </div>
      <div className="flex min-w-0 flex-col gap-[18px]">{children}</div>
    </section>
  );
}

export function Field({
  label,
  hint,
  error,
  optional,
  className = "",
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <span className="text-sm font-semibold">
        {label}
        {optional && <span className="font-normal text-ink-soft"> (اختیاری)</span>}
      </span>
      {children}
      {(error || hint) && <span className={`text-[13px] ${error ? "text-sale" : "text-ink-soft"}`}>{error || hint}</span>}
    </label>
  );
}

export function Switch({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex h-11 w-[52px] flex-none items-center"
    >
      <span
        className={`flex h-[30px] w-full rounded-full border p-[3px] transition-colors ${checked ? "justify-end border-ink bg-ink" : "border-field bg-white"}`}
      >
        <span className={`size-[22px] rounded-full ${checked ? "bg-white" : "bg-field"}`} />
      </span>
    </button>
  );
}

export function SwitchRow({ note, ...props }: { note: ReactNode } & Parameters<typeof Switch>[0]) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <div className="font-semibold">{props.label}</div>
        <div className="text-[13px] text-ink-soft">{note}</div>
      </div>
      <Switch {...props} />
    </div>
  );
}

/** A choice of one, as buttons: the chosen one is in the store's accent color. */
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <div role="group" aria-label={label} className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
            className={`h-11 rounded-shop border px-4 ${o.value === value ? "border-ink bg-highlight font-bold" : "border-edge bg-white"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Underlined tabs that filter the list below them. */
export function FilterTabs<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="no-scrollbar -mx-4 flex gap-[22px] overflow-x-auto px-4 lg:mx-0 lg:px-0">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`h-11 flex-none whitespace-nowrap border-b-2 ${o.value === value ? "border-ink font-extrabold" : "border-transparent"}`}
        >
          {o.label}
          {o.count != null && <span className="mr-1 text-[13px] font-normal text-ink-soft">{toFa(o.count)}</span>}
        </button>
      ))}
    </div>
  );
}

/** A small photo of the product, or its category's icon. */
export function Thumb({ src, iconKey, large }: { src: string | null; iconKey: string; large?: boolean }) {
  return (
    <span
      className={`relative block flex-none overflow-hidden ${large ? "h-[108px] w-[84px] rounded-shop" : "h-16 w-[52px] rounded-shop-inner"}`}
    >
      <ProductPhoto src={src} alt="" iconKey={iconKey} iconSize={large ? 28 : 22} sizes={large ? "84px" : "52px"} />
    </span>
  );
}

/** What is left of a product: one row of sizes, or one for each of its colors. */
export function StockCounts({ colors }: { colors: ProductColor[] }) {
  if (colors.length === 1 && !colors[0].name) return <SizeCounts sizes={colors[0].sizes} />;
  return (
    <ul className="flex flex-col gap-1.5">
      {colors.map((c) => (
        <li key={c.id}>
          <ColorName color={c} />
          <SizeCounts sizes={c.sizes} />
        </li>
      ))}
    </ul>
  );
}

export function ColorName({ color }: { color: Pick<ProductColor, "name" | "hex" | "images" | "totalStock"> }) {
  return (
    <span className={`flex items-center gap-1.5 text-[13px] ${color.totalStock === 0 ? "text-ink-soft" : ""}`}>
      <ColorDot hex={color.hex} photo={color.images[0]} size={13} />
      {color.name}
    </span>
  );
}

/** Every size over its count, so that shoe sizes are not mistaken for counts. */
function SizeCounts({ sizes }: { sizes: { size: string; stock: number }[] }) {
  return (
    <div className="flex flex-wrap gap-x-2.5 text-sm lg:gap-x-3.5">
      {sizes.map(({ size, stock }) => (
        <span
          key={size}
          className={`flex min-w-[22px] flex-col items-center whitespace-nowrap leading-normal ${stock === 0 ? "text-ink-soft" : ""}`}
        >
          <span className={`font-bold ${stock === 0 ? "line-through" : ""}`}>{formatSize(size)}</span>
          <span className="text-[13px] text-ink-soft">{toFa(stock)}</span>
        </span>
      ))}
    </div>
  );
}

export type Figure = { label: string; value: number; note: string; href?: string };

/** The big numbers at the top of a page: three in a row, or four that become two rows on a phone. */
export function Figures({ items }: { items: Figure[] }) {
  const four = items.length === 4;
  return (
    <div className={`grid gap-px border-y border-line bg-line ${four ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-3"}`}>
      {items.map(({ label, value, note, href }) => {
        const content = (
          <>
            <span className="text-ink-mid">{label}</span>
            <span className="text-[34px] font-extrabold leading-[1.35] lg:text-[40px]">{toFa(value)}</span>
            <span className="text-[13px] leading-[1.6] text-ink-soft">{note}</span>
          </>
        );
        const box = `flex min-w-0 flex-col bg-white pb-4 pl-3 pt-[18px] ${four ? "even:pr-3" : "not-first:pr-3"} lg:not-first:pr-5`;
        return href ? (
          <Link key={label} href={href} className={box}>
            {content}
          </Link>
        ) : (
          <div key={label} className={box}>
            {content}
          </div>
        );
      })}
    </div>
  );
}
