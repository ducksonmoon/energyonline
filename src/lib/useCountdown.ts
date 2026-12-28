import { useEffect, useState } from "react";
import { toFa } from "@/lib/format";

const two = (n: number) => String(n).padStart(2, "0");

/** ۰۵:۱۲:۴۰, for a sale that ends today. */
export function clockText(ms: number): string {
  const s = Math.floor(ms / 1000);
  return toFa(`${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`);
}

/** The two largest parts are enough: "۳ روز و ۵ ساعت", then "۵ ساعت و ۱۲ دقیقه". */
export function daysText(ms: number): string {
  const minutes = Math.ceil(ms / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes / 60) % 24;
  const parts = days > 0 ? [[days, "روز"], [hours, "ساعت"]] : [[hours, "ساعت"], [minutes % 60, "دقیقه"]];
  return parts
    .filter(([n]) => n !== 0)
    .map(([n, unit]) => `${toFa(n)} ${unit}`)
    .join(" و ");
}

/**
 * Time left until `target`. The text is null until the browser's own clock is
 * known, because the page is cached and its HTML may be a minute old.
 */
export function useCountdown(target: Date | null, format: (ms: number) => string) {
  const [left, setLeft] = useState<number | null>(null);
  const end = target?.getTime() ?? null;

  useEffect(() => {
    if (end === null) return;
    const tick = () => setLeft(Math.max(0, end - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [end]);

  return { text: left ? format(left) : null, expired: end === null || left === 0 };
}
