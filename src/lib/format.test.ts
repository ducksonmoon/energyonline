import { describe, it, expect } from "vitest";
import { toFa, formatToman, parseNumber } from "./format";

describe("toFa", () => {
  it("converts each ASCII digit to its Persian equivalent", () => {
    expect(toFa(0)).toBe("۰");
    expect(toFa("1234567890")).toBe("۱۲۳۴۵۶۷۸۹۰");
  });
  it("leaves non-digit characters untouched", () => {
    expect(toFa("M-42")).toBe("M-۴۲");
  });
});

describe("formatToman", () => {
  it("adds Persian thousands separators and the toman suffix, in Persian digits", () => {
    expect(formatToman(1250000)).toBe("۱٬۲۵۰٬۰۰۰ تومان");
  });
  it("formats small numbers without separators", () => {
    expect(formatToman(500)).toBe("۵۰۰ تومان");
  });
});

describe("parseNumber", () => {
  it("reads Persian, Arabic and Latin digits with separators", () => {
    expect(parseNumber("۲٬۸۵۰٬۰۰۰")).toBe(2_850_000);
    expect(parseNumber("٤٥")).toBe(45);
    expect(parseNumber("1,250,000 تومان")).toBe(1_250_000);
  });
  it("gives null when there is no number", () => {
    expect(parseNumber("")).toBeNull();
    expect(parseNumber("بدون تخفیف")).toBeNull();
  });
});
