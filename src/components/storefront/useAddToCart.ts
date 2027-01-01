"use client";

import { colorPhotos, pieceLabel, type ProductColor } from "@/lib/colors";
import type { ProductVM } from "@/lib/productViewModel";
import { toFa } from "@/lib/format";
import { useCartStore } from "@/store/cart";
import { useShopUi } from "@/store/shop";

/** Adds one unit and shows it: the cart itself on a wide screen, a short confirmation on a phone. */
export function useAddToCart() {
  const addItem = useCartStore((s) => s.addItem);
  const notify = useShopUi((s) => s.notify);
  const setCartOpen = useShopUi((s) => s.setCartOpen);

  return ({ id: productId, name, price, colors }: ProductVM, color: ProductColor, size: string) => {
    const stock = color.sizes.find((s) => s.size === size)?.stock ?? 0;
    const image = colorPhotos(colors, color).photos[0] ?? null;
    const piece = { productId, name, colorId: color.id, colorName: color.name, size, price, image };
    if (addItem(piece, stock) === "max-reached") {
      notify(`همین ${toFa(stock)} عدد موجود است و در سبد شماست`);
    } else if (window.matchMedia("(min-width: 1024px)").matches) {
      setCartOpen(true);
    } else {
      notify(`${name}، ${pieceLabel(color.name, size)} اضافه شد`);
    }
  };
}
