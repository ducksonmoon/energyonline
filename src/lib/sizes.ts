import { toFa } from "@/lib/format";

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

function normalizeSize(size: string): string {
  return size
    .trim()
    .toUpperCase()
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
}

/** M is 0, smaller sizes go negative and larger ones positive: XS -2, S -1, L 1, XL 2, XXL / 2XL 3. */
function letterRank(normalized: string): number | null {
  const match = /^(\d*)(X*)([SML])(?![A-Z])/.exec(normalized);
  if (!match) return null;
  const [, count, xs, base] = match;
  if (base === "M") return count || xs ? null : 0;
  // A leading number only means something in front of a single X, as in "2XL".
  if (count && xs.length !== 1) return null;
  const distance = 1 + (count ? Number(count) : xs.length);
  return base === "L" ? distance : -distance;
}

/** Letter sizes first, then numeric ones ("40", "39-41"), then free text like "فری سایز". */
function sizeGroup(normalized: string, rank: number | null): number {
  if (rank != null) return 0;
  return /^\d/.test(normalized) ? 1 : 2;
}

/**
 * Orders sizes the way a shopper reads them. Sizes are free text typed by the
 * admin, so ordering them in the database sorts alphabetically: L, M, S, XL.
 */
export function compareSizes(a: string, b: string): number {
  const na = normalizeSize(a);
  const nb = normalizeSize(b);
  const rankA = letterRank(na);
  const rankB = letterRank(nb);

  const byGroup = sizeGroup(na, rankA) - sizeGroup(nb, rankB);
  if (byGroup !== 0) return byGroup;
  if (rankA != null && rankB != null && rankA !== rankB) return rankA - rankB;
  return na.localeCompare(nb, "fa", { numeric: true });
}

export function sortBySize<T extends { size: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => compareSizes(a.size, b.size));
}

/** The sizes of several colors as one list, each with the pieces of all of them. */
export function mergeSizes(lists: { size: string; stock: number }[][]): { size: string; stock: number }[] {
  const merged = new Map<string, { size: string; stock: number }>();
  for (const { size, stock } of lists.flat()) {
    const same = merged.get(sizeKey(size));
    if (same) same.stock += stock;
    else merged.set(sizeKey(size), { size, stock });
  }
  return sortBySize([...merged.values()]);
}

/** "39-41" or "۳۹ تا ۴۱" as numbers. A slash ("32/34") is waist and length on trousers, so it is not a range. */
function sizeRange(normalized: string): [number, number] | null {
  const match = /^(\d+)\s*(?:-|–|_|تا)\s*(\d+)$/.exec(normalized);
  return match ? [Number(match[1]), Number(match[2])] : null;
}

/** One size for everybody, such as "فری سایز" or "Free size". */
function isFreeSize(normalized: string): boolean {
  return /^(فری|تک|FREE|ONE)[\s\u200c-]*(سایز|SIZE)?$/.test(normalized);
}

/** Equal for every spelling of the same size: "XXL" and "2XL", "۴۲" and "42". */
export function sizeKey(size: string): string {
  const normalized = normalizeSize(size);
  const rank = letterRank(normalized);
  if (rank != null) return `letter:${rank}`;
  const range = sizeRange(normalized);
  return range ? range.join("-") : normalized;
}

/** Whether a garment labelled `size` fits a shopper who wears `mine`. */
export function sizeFits(size: string, mine: string): boolean {
  const normalized = normalizeSize(size);
  if (isFreeSize(normalized) || sizeKey(size) === sizeKey(mine)) return true;
  const range = sizeRange(normalized);
  const wanted = Number(normalizeSize(mine));
  return range != null && wanted >= range[0] && wanted <= range[1];
}

/**
 * The sizes a shopper can filter by: everything in stock, each once and in
 * reading order. A range such as "39-41" is offered only when no single size
 * inside it is, and one-size-fits-all needs no filter.
 */
export function sizeOptions(rows: { size: string; stock: number }[]): string[] {
  const byKey = new Map<string, string>();
  for (const { size, stock } of rows) {
    if (stock > 0 && !isFreeSize(normalizeSize(size)) && !byKey.has(sizeKey(size))) byKey.set(sizeKey(size), size.trim());
  }
  const all = [...byKey.values()];
  return all
    .filter((size) => !all.some((other) => other !== size && !sizeRange(normalizeSize(other)) && sizeFits(size, other)))
    .sort(compareSizes);
}

/** "39-41" reads as "۳۹ تا ۴۱". A size with Latin letters, such as "3XL", stays as it is on the garment's label. */
export function formatSize(size: string): string {
  const range = sizeRange(normalizeSize(size));
  if (range) return toFa(range.join(" تا "));
  return /[a-z]/i.test(size) ? size.trim() : toFa(size.trim());
}

/** The size inside a sentence: "سایز M", but plain "فری سایز". */
export function sizeLabel(size: string): string {
  return isFreeSize(normalizeSize(size)) ? size.trim() : `سایز ${formatSize(size)}`;
}
