import { useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { fieldClass, iconButton, smallButton } from "@/components/admin/ui";
import { commonSizes } from "@/lib/adminProduct";
import { parseNumber, toFa } from "@/lib/format";
import { formatSize, sizeKey, sortBySize } from "@/lib/sizes";

/** `was` is the stock the form was opened with, so that saving adds the difference to whatever is left by then. */
export type SizeRow = { size: string; stock: number; was: number | null };

/** The sizes of a product, or of one of its colors, and how many there are of each. */
export function ProductSizes({
  sizes,
  saved,
  iconKey,
  onChange,
}: {
  sizes: SizeRow[];
  /** As they were when the form was opened. */
  saved: SizeRow[];
  iconKey: string;
  onChange: (sizes: SizeRow[]) => void;
}) {
  const [otherSize, setOtherSize] = useState("");

  const hasSize = (size: string) => sizes.some((s) => sizeKey(s.size) === sizeKey(size));
  function addSize(size: string) {
    if (!size.trim() || hasSize(size)) return;
    // A size that was taken out and put back is still the saved one.
    const before = saved.find((s) => sizeKey(s.size) === sizeKey(size));
    onChange(sortBySize([...sizes, before ? { ...before, stock: 0 } : { size: size.trim(), stock: 0, was: null }]));
  }
  const setStock = (size: string, stock: number) =>
    onChange(sizes.map((s) => (s.size === size ? { ...s, stock: Math.min(9999, Math.max(0, stock)) } : s)));

  return (
    <div className="flex flex-col gap-4">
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
              onClick={() => onChange(sizes.filter((s) => s.size !== size))}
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
    </div>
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
