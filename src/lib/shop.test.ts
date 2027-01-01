import { describe, it, expect } from "vitest";
import type { ProductVM } from "./productViewModel";
import {
  DEFAULT_QUERY,
  listProducts,
  mySizesInStock,
  obviousSize,
  parseShopQuery,
  pickRail,
  pickRelated,
  shopCategories,
  shopHref,
} from "./shop";

function product(id: string, stock: Record<string, number>, extra: Partial<ProductVM> = {}): ProductVM {
  return {
    id,
    name: id,
    categoryKey: "jacket",
    catLabel: "کاپشن",
    price: 1000,
    isOffer: false,
    featured: false,
    offRail: false,
    colors: [],
    image: `/${id}.jpg`,
    sizes: Object.entries(stock).map(([size, n]) => ({ size, stock: n })),
    totalStock: Object.values(stock).reduce((a, b) => a + b, 0),
    ...extra,
  } as ProductVM;
}

const ids = (list: ProductVM[]) => list.map((p) => p.id);

describe("shop address", () => {
  it("survives a round trip and leaves defaults out", () => {
    const query = { category: "pants", sort: "low" as const, search: "جین راسته" };
    expect(parseShopQuery(shopHref(query).slice(1))).toEqual(query);
    expect(shopHref(DEFAULT_QUERY)).toBe("/");
  });
  it("ignores values it does not know", () => {
    expect(parseShopQuery("?sort=random")).toEqual(DEFAULT_QUERY);
  });
});

describe("listProducts", () => {
  const list = [
    product("sold-out", { M: 0 }, { price: 1 }),
    product("bomber", { M: 2, L: 0 }, { price: 300 }),
    product("jeans", { L: 1 }, { price: 200, categoryKey: "pants", catLabel: "شلوار", isOffer: true }),
    product("socks", { "39-41": 1 }, { price: 100, categoryKey: "socks", catLabel: "جوراب" }),
  ];
  const run = (change: Partial<typeof DEFAULT_QUERY>, sizes: string[] = []) =>
    ids(listProducts(list, { ...DEFAULT_QUERY, ...change }, sizes));

  it("keeps the shop's own order but puts sold-out products last, whatever the sorting", () => {
    expect(run({})).toEqual(["bomber", "jeans", "socks", "sold-out"]);
    expect(run({ sort: "low" })).toEqual(["socks", "jeans", "bomber", "sold-out"]);
    expect(run({ sort: "high" })).toEqual(["bomber", "jeans", "socks", "sold-out"]);
  });
  it("shows only what is in stock in the shopper's size", () => {
    expect(run({}, ["M"])).toEqual(["bomber"]);
    expect(run({}, ["L"])).toEqual(["jeans"]);
    expect(run({}, ["M", "40"])).toEqual(["bomber", "socks"]);
  });
  it("filters by category, discount and text, also in the category's name", () => {
    expect(run({ category: "pants" })).toEqual(["jeans"]);
    expect(run({ category: "offers" })).toEqual(["jeans"]);
    expect(run({ search: " JEA " })).toEqual(["jeans"]);
    expect(run({ search: "جوراب" })).toEqual(["socks"]);
  });
  it("finds a color, also together with the product's name", () => {
    const colors = [{ name: "مشکی" }, { name: "قرمز" }] as ProductVM["colors"];
    const hoodies = [product("هودی ایگنایت", { M: 1 }, { colors }), product("هودی ساده", { M: 1 })];
    const found = (search: string) => ids(listProducts(hoodies, { ...DEFAULT_QUERY, search }, []));
    expect(found("هودی قرمز")).toEqual(["هودی ایگنایت"]);
    expect(found("هودی سبز")).toEqual([]);
    expect(found("هودی")).toHaveLength(2);
  });
  it("does not reorder the list it was given", () => {
    run({ sort: "low" });
    expect(ids(list)[0]).toBe("sold-out");
  });
});

describe("sizes of one product", () => {
  const p = product("tee", { S: 1, M: 2, XL: 0 });
  it("finds the shopper's sizes that are left", () => {
    expect(mySizesInStock(p, ["M", "XL"])).toEqual(["M"]);
  });
  it("chooses a size only when there is nothing to choose", () => {
    expect(obviousSize(p, [])).toBeNull();
    expect(obviousSize(p, ["M"])).toBe("M");
    expect(obviousSize(p, ["S", "M"])).toBeNull();
    expect(obviousSize(product("last", { S: 0, M: 1 }), ["XL"])).toBe("M");
  });
});

describe("pickRail", () => {
  it("never hangs something that is sold out, not even a featured product", () => {
    expect(ids(pickRail([product("gone", { M: 0 }, { featured: true }), product("here", { M: 1 })], []))).toEqual([
      "here",
    ]);
  });
  it("does not fill a free place with what the admin took off", () => {
    expect(ids(pickRail([product("off", { M: 1 }, { offRail: true }), product("here", { M: 1 })], []))).toEqual(["here"]);
  });
  it("starts with the admin's picks, then one of each category, then those without a photo", () => {
    const products = [
      product("jacket-1", { M: 1 }),
      product("jacket-2", { M: 1 }),
      product("no-photo", { M: 1 }, { categoryKey: "shirt", image: null }),
      product("pants-1", { M: 1 }, { categoryKey: "pants" }),
      product("pick", { M: 1 }, { categoryKey: "shoes", featured: true }),
    ];
    expect(ids(pickRail(products, [], 5))).toEqual(["pick", "jacket-1", "pants-1", "jacket-2", "no-photo"]);
    expect(pickRail(products, [])).toHaveLength(4);
  });
  it("hangs trousers between the wider pieces", () => {
    const pants = { categoryKey: "pants", iconKey: "pants", featured: true };
    const products = [product("p1", { M: 1 }, pants), product("p2", { M: 1 }, pants), product("j", { M: 1 }), product("s", { M: 1 }, { categoryKey: "shoes" })];
    expect(ids(pickRail(products, []))).toEqual(["j", "p1", "s", "p2"]);
    expect(ids(pickRail(products.slice(0, 2), []))).toEqual(["p1", "p2"]);
  });
  it("hangs the shopper's size", () => {
    expect(ids(pickRail([product("a", { M: 1, L: 0 }), product("b", { L: 1 })], ["L"]))).toEqual(["b"]);
  });
});

describe("pickRelated", () => {
  it("offers other categories first and leaves out the product itself and what is sold out", () => {
    const self = product("self", { M: 1 });
    const products = [
      self,
      product("same", { M: 1 }),
      product("gone", { M: 0 }, { categoryKey: "pants" }),
      product("other", { M: 1 }, { categoryKey: "pants" }),
    ];
    expect(ids(pickRelated(products, self))).toEqual(["other", "same"]);
  });
});

describe("shopCategories", () => {
  const categories = [
    { key: "jacket", label: "کاپشن", iconKey: "jacket" },
    { key: "bags", label: "کیف", iconKey: "bag" },
  ];
  it("leaves out empty categories, and discounts when nothing is discounted", () => {
    const keys = (products: ProductVM[]) => shopCategories(categories, products).map((c) => c.key);
    expect(keys([product("a", { M: 1 })])).toEqual(["all", "jacket"]);
    expect(keys([product("a", { M: 1 }, { isOffer: true })])).toEqual(["all", "offers", "jacket"]);
  });
  it("takes the first photo in the category", () => {
    const products = [product("a", { M: 1 }, { image: null }), product("b", { M: 1 })];
    expect(shopCategories(categories, products).find((c) => c.key === "jacket")?.image).toBe("/b.jpg");
  });
});
