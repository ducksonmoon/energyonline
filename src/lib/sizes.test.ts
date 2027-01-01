import { describe, it, expect } from "vitest";
import { compareSizes, formatSize, mergeSizes, sizeFits, sizeKey, sizeLabel, sizeOptions, sortBySize } from "./sizes";

const sorted = (sizes: string[]) => [...sizes].sort(compareSizes);

describe("compareSizes", () => {
  it("orders letter sizes from small to large, not alphabetically", () => {
    expect(sorted(["L", "M", "S", "XL"])).toEqual(["S", "M", "L", "XL"]);
  });

  it("handles both spellings of the extra sizes", () => {
    expect(sorted(["3XL", "XL", "XXS", "XXL", "XS", "L", "4XL", "S"])).toEqual([
      "XXS",
      "XS",
      "S",
      "L",
      "XL",
      "XXL",
      "3XL",
      "4XL",
    ]);
  });

  it("ignores case and surrounding spaces", () => {
    expect(sorted(["xl", " m ", "S"])).toEqual(["S", " m ", "xl"]);
  });

  it("orders numeric sizes by value", () => {
    expect(sorted(["100", "42", "9", "40"])).toEqual(["9", "40", "42", "100"]);
    expect(sorted(["42-44", "39-41"])).toEqual(["39-41", "42-44"]);
  });

  it("reads Persian digits as numbers", () => {
    expect(sorted(["۱۰۰", "42", "۴۰", "۲XL", "L"])).toEqual(["L", "۲XL", "۴۰", "42", "۱۰۰"]);
  });

  it("places combined sizes after their first size", () => {
    expect(sorted(["L/XL", "M", "S/M", "S"])).toEqual(["S", "S/M", "M", "L/XL"]);
  });

  it("puts letters first, then numbers, then free text", () => {
    expect(sorted(["فری سایز", "40", "M"])).toEqual(["M", "40", "فری سایز"]);
  });
});

describe("sortBySize", () => {
  it("returns sorted rows without mutating the input", () => {
    const rows = [
      { size: "L", stock: 1 },
      { size: "S", stock: 2 },
    ];
    expect(sortBySize(rows)).toEqual([
      { size: "S", stock: 2 },
      { size: "L", stock: 1 },
    ]);
    expect(rows[0].size).toBe("L");
  });
});

describe("sizeFits", () => {
  it("matches every spelling of the same size", () => {
    expect(sizeFits("xl ", "XL")).toBe(true);
    expect(sizeFits("XXL", "2XL")).toBe(true);
    expect(sizeFits("۴۲", "42")).toBe(true);
    expect(sizeFits("L", "XL")).toBe(false);
    expect(sizeKey("M")).not.toBe(sizeKey("42"));
  });
  it("matches a number inside a range, in either spelling", () => {
    expect(sizeFits("39-41", "40")).toBe(true);
    expect(sizeFits("۳۹ تا ۴۱", "41")).toBe(true);
    expect(sizeFits("39-41", "42")).toBe(false);
    expect(sizeFits("39-41", "M")).toBe(false);
  });
  it("reads a slash as waist and length, not as a range", () => {
    expect(sizeFits("30/34", "32")).toBe(false);
  });
  it("fits everybody when there is one size", () => {
    for (const size of ["فری سایز", "Free Size", "one size", "تک‌سایز"]) expect(sizeFits(size, "M")).toBe(true);
  });
});

describe("sizeOptions", () => {
  const options = (stock: Record<string, number>) =>
    sizeOptions(Object.entries(stock).map(([size, n]) => ({ size, stock: n })));

  it("offers each size in stock once, in reading order", () => {
    expect(options({ XL: 1, "42": 1, M: 2, " m": 1, "41": 0, S: 1 })).toEqual(["S", "M", "XL", "42"]);
  });
  it("offers a range only when no single size inside it is there", () => {
    expect(options({ "39-41": 1, "42-44": 1, "40": 1 })).toEqual(["40", "42-44"]);
  });
  it("offers no button for one size fits all", () => {
    expect(options({ "فری سایز": 3, M: 1 })).toEqual(["M"]);
  });
});

describe("formatSize", () => {
  it("writes numbers and ranges in Persian and leaves letters alone", () => {
    expect(formatSize("39-41")).toBe("۳۹ تا ۴۱");
    expect(formatSize("42")).toBe("۴۲");
    expect(formatSize("XL")).toBe("XL");
    expect(formatSize("3XL")).toBe("3XL");
  });
});

describe("sizeLabel", () => {
  it("does not say size twice", () => {
    expect(sizeLabel("M")).toBe("سایز M");
    expect(sizeLabel("فری سایز")).toBe("فری سایز");
  });
});

describe("mergeSizes", () => {
  it("adds the same size of several colors together, however it is written", () => {
    const red = [
      { size: "M", stock: 1 },
      { size: "L", stock: 0 },
    ];
    const black = [
      { size: "s", stock: 2 },
      { size: "m", stock: 3 },
    ];
    expect(mergeSizes([red, black])).toEqual([
      { size: "s", stock: 2 },
      { size: "M", stock: 4 },
      { size: "L", stock: 0 },
    ]);
    expect(red[0].stock).toBe(1);
  });
});
