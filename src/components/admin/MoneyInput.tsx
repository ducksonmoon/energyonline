import type { ComponentProps } from "react";
import { inputClass } from "@/components/admin/ui";
import { formatNumber, parseNumber } from "@/lib/format";

/** A price in Toman, written the way it is read: ۲٬۸۵۰٬۰۰۰. Takes Persian and Latin digits. */
export function MoneyInput({
  value,
  onChange,
  invalid,
  className = "",
  ...props
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  invalid?: boolean;
} & Omit<ComponentProps<"input">, "value" | "onChange">) {
  return (
    <span className={`relative block ${className}`}>
      <input
        {...props}
        inputMode="numeric"
        autoComplete="off"
        aria-invalid={invalid || undefined}
        value={value == null ? "" : formatNumber(value)}
        onChange={(e) => onChange(parseNumber(e.target.value))}
        className={`${inputClass} pl-14`}
      />
      <span aria-hidden="true" className="pointer-events-none absolute left-3.5 top-0 text-[13px] leading-[48px] text-ink-soft">
        تومان
      </span>
    </span>
  );
}
