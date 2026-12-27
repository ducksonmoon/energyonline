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
