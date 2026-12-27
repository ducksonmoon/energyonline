import { describe, it, expect } from "vitest";
import { compareSizes, sortBySize } from "./sizes";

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
