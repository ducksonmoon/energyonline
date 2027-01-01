import { cartTotal, type CartItem } from "@/lib/cart";
import { pieceLabel } from "@/lib/colors";
import { formatToman, toFa } from "@/lib/format";

/**
 * The message a customer sends to the shop on Instagram. Each line starts with
 * the quantity: a line that starts with the size ("M") would be laid out left
 * to right inside the chat and come out scrambled.
 */
export function orderText(items: CartItem[]): string {
  return [
    "سلام، این سفارش من است:",
    ...items.map((i) => `• ${toFa(i.qty)} عدد ${i.name}، ${pieceLabel(i.colorName, i.size)}`),
    `جمع: ${formatToman(cartTotal(items))}`,
  ].join("\n");
}

const cleanHandle = (handle: string) => handle.trim().replace(/^@/, "");

export function instagramUrl(handle: string): string {
  return `https://instagram.com/${cleanHandle(handle)}`;
}

/** Opens the chat itself instead of the profile. Meta's ig.me links cannot carry a message, hence the copy button. */
export function instagramChatUrl(handle: string): string {
  return `https://ig.me/m/${cleanHandle(handle)}`;
}

export function telegramUrl(handle: string): string {
  return `https://t.me/${cleanHandle(handle)}`;
}
