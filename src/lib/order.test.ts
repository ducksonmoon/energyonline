import { describe, it, expect } from "vitest";
import { instagramChatUrl, instagramUrl, orderText } from "./order";

const line = { id: "1", productId: "p", colorId: null, colorName: "", image: null };

describe("orderText", () => {
  it("lists quantity, name and size on each line and the total at the end", () => {
    expect(
      orderText([
        { ...line, name: "کاپشن بمبر", size: "M", price: 2850000, qty: 1 },
        { ...line, name: "جوراب", size: "39-41", price: 390000, qty: 2 },
      ])
    ).toBe(
      "سلام، این سفارش من است:\n• ۱ عدد کاپشن بمبر، سایز M\n• ۲ عدد جوراب، سایز ۳۹ تا ۴۱\nجمع: ۳٬۶۳۰٬۰۰۰ تومان"
    );
  });

  it("names the color of what comes in several", () => {
    const red = { ...line, name: "هودی", colorId: "c1", colorName: "قرمز", size: "M", price: 1000, qty: 1 };
    expect(orderText([red])).toContain("• ۱ عدد هودی، قرمز، سایز M");
  });
});

describe("Instagram links", () => {
  it("accept the handle with or without @", () => {
    expect(instagramUrl("@shop")).toBe("https://instagram.com/shop");
    expect(instagramChatUrl(" shop ")).toBe("https://ig.me/m/shop");
  });
});
