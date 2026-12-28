import { revalidatePath } from "next/cache";

/**
 * Refreshes every cached page of the shop. A product page also shows the
 * categories, the cart's checkout step and other products, so a change to any
 * of them concerns all product pages, not just the one that was edited.
 */
export function revalidateStorefront() {
  revalidatePath("/");
  revalidatePath("/product/[id]", "page");
}
