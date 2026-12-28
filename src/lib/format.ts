const FA_DIGITS: Record<string, string> = {
  "0": "۰",
  "1": "۱",
  "2": "۲",
  "3": "۳",
  "4": "۴",
  "5": "۵",
  "6": "۶",
  "7": "۷",
  "8": "۸",
  "9": "۹",
};

export function toFa(n: number | string): string {
  return String(n).replace(/[0-9]/g, (d) => FA_DIGITS[d]);
}

/** Persian digits with the Persian thousands separator: ۱٬۲۵۰٬۰۰۰ */
export function formatNumber(n: number): string {
  return toFa(Number(n).toLocaleString("en-US").replaceAll(",", "٬"));
}

/** The number in what someone typed, with Persian or Latin digits and any separators. Null when there is none. */
export function parseNumber(text: string): number | null {
  const digits = text
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/\D/g, "");
  return digits ? Number(digits.slice(0, 12)) : null;
}

export function formatToman(n: number): string {
  return `${formatNumber(n)} تومان`;
}
