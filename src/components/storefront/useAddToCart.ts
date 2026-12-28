"use client";

import type { ProductVM } from "@/lib/productViewModel";
import { toFa } from "@/lib/format";
import { sizeLabel } from "@/lib/sizes";
import { useCartStore } from "@/store/cart";
import { useShopUi } from "@/store/shop";

/** Adds one unit and shows it: the cart itself on a wide screen, a short confirmation on a phone. */
export function useAddToCart() {
  const addItem = useCartStore((s) => s.addItem);
  const notify = useShopUi((s) => s.notify);
  const setCartOpen = useShopUi((s) => s.setCartOpen);

  return (product: ProductVM, size: string) => {
    const stock = product.sizes.find((s) => s.size === size)?.stock ?? 0;
    const { id: productId, name, price, image } = product;
    if (addItem({ productId, name, size, price, image }, stock) === "max-reached") {
      notify(`همین ${toFa(stock)} عدد موجود است و در سبد شماست`);
    } else if (window.matchMedia("(min-width: 1024px)").matches) {
      setCartOpen(true);
    } else {
      notify(`${name}، ${sizeLabel(size)} اضافه شد`);
    }
  };
}
