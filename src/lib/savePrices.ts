import "server-only";
import { z } from "zod";
import type { ActionResult } from "@/lib/actionResult";
import { db } from "@/lib/db";

const schema = z.array(z.object({ id: z.string(), price: z.number().int().positive().nullable() })).max(5000);

export type PriceChange = z.infer<typeof schema>[number];

/** Sets one of the two lower prices on several products, all or none. Null takes the product out of it. */
export async function savePrices(field: "discountPrice" | "flashPrice", input: PriceChange[]): Promise<ActionResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: "قیمت‌ها درست نیست" };
  const changes = parsed.data;

  const products = await db.product.findMany({
    where: { id: { in: changes.map((c) => c.id) } },
    select: { id: true, name: true, basePrice: true },
  });
  const byId = new Map(products.map((p) => [p.id, p]));
  for (const { id, price } of changes) {
    const product = byId.get(id);
    if (product && price != null && price >= product.basePrice) {
      return { error: `قیمت «${product.name}» باید کمتر از قیمت اصلیش باشه` };
    }
  }
  await db.$transaction(
    changes.filter((c) => byId.has(c.id)).map(({ id, price }) => db.product.update({ where: { id }, data: { [field]: price } }))
  );
}
