import { describe, expect, it } from "vitest";
import { byColor, colorPhotos, pieceLabel, shownColor, type ProductColor } from "./colors";

function color(name: string, stock: Record<string, number>, images: string[] = []): ProductColor {
  const sizes = Object.entries(stock).map(([size, n]) => ({ size, stock: n }));
  return { id: name, name, hex: null, images, sizes, totalStock: sizes.reduce((sum, s) => sum + s.stock, 0) };
}

const black = color("مشکی", { M: 0, L: 0 }, ["/black.webp"]);
const red = color("قرمز", { M: 2, L: 0 }, ["/red.webp"]);
const blue = color("آبی روشن", { M: 0, L: 1 });
const colors = [black, red, blue];

describe("byColor", () => {
  const row = (id: string, colorId: string | null) => ({ id, colorId });
  const product = (names: string[], rows: { id: string; colorId: string | null }[]) =>
    ({
      colors: names.map((name) => ({ id: name, name, hex: null })),
      sizes: rows,
      images: rows,
    }) as unknown as Parameters<typeof byColor>[0];

  it("gives a product without colors as one group", () => {
    const [only, ...more] = byColor(product([], [row("a", null), row("b", null)]));
    expect(more).toEqual([]);
    expect(only).toMatchObject({ id: null, name: "", sizes: [{ id: "a" }, { id: "b" }] });
  });
  it("gives each color what is its own", () => {
    expect(byColor(product(["x", "y"], [row("a", "y"), row("b", "x")]))).toMatchObject([
      { id: "x", sizes: [{ id: "b" }], images: [{ id: "b" }] },
      { id: "y", sizes: [{ id: "a" }], images: [{ id: "a" }] },
    ]);
  });
});

describe("shownColor", () => {
  it("is the first one in stock", () => {
    expect(shownColor(colors)).toBe(red);
  });
  it("is one in the shopper's size when there is one", () => {
    expect(shownColor(colors, ["L"])).toBe(blue);
    expect(shownColor(colors, ["XS"])).toBe(red);
  });
  it("is the one searched for, even sold out", () => {
    expect(shownColor(colors, [], "هودی آبی")).toBe(blue);
    expect(shownColor(colors, ["L"], "مشکی")).toBe(black);
    expect(shownColor(colors, [], "هودی ی")).toBe(red);
  });
  it("is the first when nothing is left", () => {
    expect(shownColor([black, color("سبز", { M: 0 })])).toBe(black);
  });
});

describe("colorPhotos", () => {
  it("borrows another color's photos and says whose they are", () => {
    expect(colorPhotos(colors, red)).toEqual({ photos: ["/red.webp"], of: null });
    expect(colorPhotos(colors, blue)).toEqual({ photos: ["/black.webp"], of: "مشکی" });
    expect(colorPhotos([blue], blue)).toEqual({ photos: [], of: null });
  });
});

describe("pieceLabel", () => {
  it("leaves the color out where there is none", () => {
    expect(pieceLabel("قرمز", "M")).toBe("قرمز، سایز M");
    expect(pieceLabel("", "39-41")).toBe("سایز ۳۹ تا ۴۱");
  });
});
