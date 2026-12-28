import { describe, expect, it } from "vitest";
import type { ProductVM } from "@/lib/productViewModel";
import {
  categoryDescription,
  jsonLd,
  parseHours,
  productDescription,
  productSchema,
  verificationCode,
} from "@/lib/seo";

const product = {
  id: "p1",
  name: "کاپشن بمبر",
  description: "کاپشن گرم با آستر.",
  catLabel: "کاپشن",
  price: 2_850_000,
  totalStock: 3,
  images: ["/uploads/a.webp"],
  sizes: [
    { size: "S", stock: 0 },
    { size: "M", stock: 2 },
    { size: "L", stock: 1 },
  ],
} as ProductVM;

describe("productDescription", () => {
  it("adds price and the sizes in stock to the product's own text", () => {
    expect(productDescription(product)).toBe(
      "کاپشن گرم با آستر. قیمت ۲٬۸۵۰٬۰۰۰ تومان. سایزهای موجود: M، L."
    );
  });

  it("works without a description, a price or stock", () => {
    const bare = { ...product, description: "", price: 0, sizes: [] };
    expect(productDescription(bare)).toBe("پوشاک اورجینال ترکیه از فروشگاه انرژی. فعلاً ناموجود.");
  });

  it("shortens a long text at a word and keeps the price", () => {
    const text = productDescription({ ...product, description: "پارچه ضخیم و نرم، ".repeat(30) });
    expect(text.length).toBeLessThanOrEqual(162);
    expect(text).toMatch(/(پارچه|ضخیم|و|نرم)… قیمت ۲٬۸۵۰٬۰۰۰ تومان/);
  });
});

describe("categoryDescription", () => {
  it("counts what can be bought and gives the lowest price", () => {
    const soldOut = { ...product, totalStock: 0, price: 100 };
    expect(categoryDescription("کاپشن", [product, soldOut])).toContain("۱ مدل کاپشن اورجینال ترکیه، از ۲٬۸۵۰٬۰۰۰ تومان");
    expect(categoryDescription("کاپشن", [soldOut])).toContain("فعلاً مدلی موجود نیست");
  });
});

describe("structured data", () => {
  it("cannot close its own script tag", () => {
    const text = jsonLd({ name: "</script><script>alert(1)</script>" });
    expect(text).not.toContain("<");
    expect(JSON.parse(text).name).toBe("</script><script>alert(1)</script>");
  });

  it("gives the price in Rial and says how the product can be bought", () => {
    expect(productSchema(product, false).offers).toMatchObject({
      price: 28_500_000,
      priceCurrency: "IRR",
      availability: "https://schema.org/InStock",
    });
    expect(productSchema(product, true).offers.availability).toBe("https://schema.org/InStoreOnly");
    expect(productSchema({ ...product, totalStock: 0 }, true).offers.availability).toBe("https://schema.org/OutOfStock");
  });

  it("reads opening hours and leaves out what is not a time", () => {
    expect(parseHours("۱۰ تا ۲۱")).toEqual({ opens: "10:00", closes: "21:00" });
    expect(parseHours("ساعت 9:30 تا ۲۴")).toEqual({ opens: "09:30", closes: "23:59" });
    expect(parseHours("تعطیل")).toBeNull();
    expect(parseHours("۱۰ تا ۱۳ و ۱۷ تا ۲۱")).toBeNull();
  });
});

describe("verificationCode", () => {
  const code = "aBcD1234_efGh-5678ijKL90mnOPqrST";
  it("takes the code out of Google's tag", () => {
    expect(verificationCode(`<meta name="google-site-verification" content="${code}" />`)).toBe(code);
    expect(verificationCode(` ${code} `)).toBe(code);
    expect(verificationCode("")).toBe("");
  });
  it("refuses anything else", () => {
    expect(verificationCode("سلام")).toBeNull();
    expect(verificationCode('"><script>')).toBeNull();
  });
});
