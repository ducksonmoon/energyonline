import { describe, it, expect } from "vitest";
import { instagramChatUrl, instagramUrl, orderText } from "./order";

const line = { id: "1", productId: "p", image: null };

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
});

describe("Instagram links", () => {
  it("accept the handle with or without @", () => {
    expect(instagramUrl("@shop")).toBe("https://instagram.com/shop");
    expect(instagramChatUrl(" shop ")).toBe("https://ig.me/m/shop");
  });
});
