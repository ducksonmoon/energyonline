"use server";

import { revalidateStorefront } from "@/lib/revalidate";
import type { ActionResult } from "@/lib/actionResult";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { effectivePrice, isFlashSaleActive } from "@/lib/derived";

/** Sells one piece; `colorId` is null for a product without colors. The pages show its stock, so the product counts as changed (the sitemap reads that). */
export async function sellItem(
  productId: string,
  colorId: string | null,
  size: string
): Promise<{ error: string } | { saleId: string }> {
  const session = await requireAdmin();

  const saleId = await db.$transaction(async (tx) => {
    // Everything that changes a product's stock starts with the product itself.
    // The database then makes two such changes wait for each other, where taking
    // the rows in a different order would leave both waiting, until one fails.
    const { count: products } = await tx.product.updateMany({ where: { id: productId }, data: { updatedAt: new Date() } });
    if (products === 0) return null;

    // Conditional decrement (only rows where stock is still > 0), not a
    // read-then-write: if two employees sell the last unit of the same
    // size at the same moment, only one UPDATE can match and win — the
    // other gets count 0 and the "not available" error below, instead of
    // both succeeding and taking stock negative.
    const { count } = await tx.productSize.updateMany({
      where: { productId, colorId, size, stock: { gt: 0 } },
      data: { stock: { decrement: 1 } },
    });
    if (count === 0) return null;

    const product = await tx.product.findUniqueOrThrow({ where: { id: productId }, include: { colors: true } });
    const colorName = product.colors.find((c) => c.id === colorId)?.name;
    const settings = await tx.storeSettings.findUnique({ where: { id: 1 } });
    const price = effectivePrice(product, settings != null && isFlashSaleActive(settings));
    const sale = await tx.sale.create({ data: { productId, colorId, colorName, size, price, soldBy: session.username } });
    return sale.id;
  });

  revalidateStorefront();
  return saleId ? { saleId } : { error: "این سایز همین الان تموم شد" };
}

export async function undoSale(saleId: string): Promise<ActionResult> {
  await requireAdmin();

  const undone = await db.$transaction(async (tx) => {
    const sale = await tx.sale.findUnique({ where: { id: saleId } });
    if (!sale) return false;
    await tx.product.updateMany({ where: { id: sale.productId }, data: { updatedAt: new Date() } });
    // Deleting before the stock goes back makes a second tap, or a colleague's, find nothing to undo.
    if ((await tx.sale.deleteMany({ where: { id: saleId } })).count === 0) return false;
    await tx.productSize.updateMany({
      where: { productId: sale.productId, colorId: sale.colorId, size: sale.size },
      data: { stock: { increment: 1 } },
    });
    return true;
  });

  revalidateStorefront();
  if (!undone) return { error: "این فروش قبلا برگشته" };
}
