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
  colors: [{ id: null, name: "", totalStock: 3 }],
} as ProductVM;

const hoodie = {
  ...product,
  colors: [
    { id: "c1", name: "مشکی", images: ["/uploads/a.webp"], totalStock: 3 },
    { id: "c2", name: "قرمز", images: [] as string[], totalStock: 0 },
  ],
} as ProductVM;

describe("productDescription", () => {
  it("adds price and the sizes in stock to the product's own text", () => {
    expect(productDescription(product)).toBe(
      "کاپشن گرم با آستر. قیمت ۲٬۸۵۰٬۰۰۰ تومان. سایزهای موجود: M، L."
    );
  });

  it("names the colors that are left", () => {
    expect(productDescription(hoodie)).toContain("رنگ: مشکی. سایزهای موجود");
  });

  it("works without a description, a price or stock", () => {
    const bare = { ...product, description: "", price: 0, sizes: [] };
    expect(productDescription(bare)).toBe("پوشاک از فروشگاه انرژی. فعلاً ناموجود.");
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
    expect(categoryDescription("کاپشن", [product, soldOut])).toContain("۱ مدل کاپشن، از ۲٬۸۵۰٬۰۰۰ تومان");
    expect(categoryDescription("کاپشن", [soldOut])).toContain("فعلاً مدلی موجود نیست");
  });
});

function offerOf(p: ProductVM, salesPaused: boolean) {
  const schema = productSchema(p, salesPaused);
  return "offers" in schema ? schema.offers : undefined;
}

describe("structured data", () => {
  it("cannot close its own script tag", () => {
    const text = jsonLd({ name: "</script><script>alert(1)</script>" });
    expect(text).not.toContain("<");
    expect(JSON.parse(text).name).toBe("</script><script>alert(1)</script>");
  });

  it("gives the price in Rial and says how the product can be bought", () => {
    expect(offerOf(product, false)).toMatchObject({
      price: 28_500_000,
      priceCurrency: "IRR",
      availability: "https://schema.org/InStock",
    });
    expect(offerOf(product, true)?.availability).toBe("https://schema.org/InStoreOnly");
    expect(offerOf({ ...product, totalStock: 0 }, true)?.availability).toBe("https://schema.org/OutOfStock");
  });

  it("lists each color with its own address and stock", () => {
    const schema = productSchema(hoodie, false);
    const colors = "hasVariant" in schema ? schema.hasVariant : [];
    expect(schema["@type"]).toBe("ProductGroup");
    expect(colors).toMatchObject([
      { color: "مشکی", offers: { availability: "https://schema.org/InStock" } },
      { color: "قرمز", offers: { availability: "https://schema.org/OutOfStock" } },
    ]);
    expect(decodeURIComponent(colors[1].offers.url)).toMatch(/\/product\/p1\?color=قرمز$/);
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
