import { describe, it, expect } from "vitest";
import { clockText, daysText } from "./useCountdown";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

describe("clockText", () => {
  it("pads every part and lets hours pass 24", () => {
    expect(clockText(5 * HOUR + 2 * MINUTE + 9000)).toBe("۰۵:۰۲:۰۹");
    expect(clockText(30 * HOUR)).toBe("۳۰:۰۰:۰۰");
  });
});

describe("daysText", () => {
  it("gives the two largest parts and leaves out zeros", () => {
    expect(daysText(74 * HOUR + 5 * MINUTE)).toBe("۳ روز و ۲ ساعت");
    expect(daysText(48 * HOUR)).toBe("۲ روز");
    expect(daysText(5 * HOUR + 12 * MINUTE)).toBe("۵ ساعت و ۱۲ دقیقه");
  });
  it("never says nothing while time is left", () => {
    expect(daysText(1000)).toBe("۱ دقیقه");
  });
});
