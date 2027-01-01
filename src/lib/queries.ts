import { cache } from "react";
import { db } from "@/lib/db";
import { isFlashPrice, isOffer } from "@/lib/derived";
import { addDays, startOfDay, startOfMonth } from "@/lib/jalali";
import { sortBySize } from "@/lib/sizes";
import type { Prisma } from "@/generated/prisma";

export type ProductWithRelations = Prisma.ProductGetPayload<{
  include: { category: true; colors: true; sizes: true; images: true };
}>;

/** The root layout asks for them too, so they are read once per request. */
export const getStoreSettings = cache(async () => {
  const settings = await db.storeSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
  return settings;
});

export async function getCategories() {
  return db.category.findMany({ orderBy: { sortOrder: "asc" } });
}

/** The numbers in the panel's menu. */
export const getNavCounts = cache(async () => {
  const prices = await db.product.findMany({ select: { basePrice: true, discountPrice: true, flashPrice: true } });
  return {
    products: prices.length,
    discounts: prices.filter((p) => isOffer(p)).length,
    specialDay: prices.filter((p) => isFlashPrice(p, true)).length,
  };
});

/** Staff accounts with what each sold in the last seven days. Sales keep the name they were entered under. */
export async function getEmployees() {
  const [users, sales] = await Promise.all([
    db.adminUser.findMany({ select: { id: true, username: true }, orderBy: { username: "asc" } }),
    db.sale.groupBy({ by: ["soldBy"], _count: true, where: { createdAt: { gte: addDays(startOfDay(), -6) } } }),
  ]);
  const count = new Map(sales.map((s) => [s.soldBy, s._count]));
  return users.map((u) => ({ ...u, weekSales: count.get(u.username) ?? 0 }));
}

export async function getProductsWithRelations(): Promise<ProductWithRelations[]> {
  const products = await db.product.findMany({
    include: {
      category: true,
      colors: { orderBy: { sortOrder: "asc" } },
      sizes: true,
      images: { orderBy: { sortOrder: "asc" } },
    },
    orderBy: { sortOrder: "asc" },
  });
  return products.map((p) => ({ ...p, sizes: sortBySize(p.sizes) }));
}

export async function getProductById(id: string): Promise<ProductWithRelations | null> {
  const product = await db.product.findUnique({
    where: { id },
    include: {
      category: true,
      colors: { orderBy: { sortOrder: "asc" } },
      sizes: true,
      images: { orderBy: { sortOrder: "asc" } },
    },
  });
  return product && { ...product, sizes: sortBySize(product.sizes) };
}

/** How many other products are picked for the rail by hand. */
export async function getRailPicks(exceptId?: string) {
  return db.product.count({ where: { featuredInHero: true, id: { not: exceptId } } });
}

async function sumSales(from: Date) {
  const { _count, _sum } = await db.sale.aggregate({
    where: { createdAt: { gte: from } },
    _count: true,
    _sum: { price: true },
  });
  return { count: _count, revenue: _sum.price ?? 0 };
}

export const getTodaySales = () => sumSales(startOfDay());
export const getWeekSales = () => sumSales(addDays(startOfDay(), -6));

export async function getRecentSales(limit: number) {
  return db.sale.findMany({
    include: { product: { select: { name: true } }, color: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getSalesReport() {
  const today = startOfDay();
  const firstDay = addDays(today, -6);

  const [todaySales, week, month, weekRows, byProduct, byStaff, recent] = await Promise.all([
    getTodaySales(),
    getWeekSales(),
    sumSales(startOfMonth()),
    db.sale.findMany({ where: { createdAt: { gte: firstDay } }, select: { createdAt: true, price: true } }),
    db.sale.groupBy({ by: ["productId"], _count: true, _sum: { price: true } }),
    db.sale.groupBy({ by: ["soldBy"], _count: true, _sum: { price: true } }),
    getRecentSales(20),
  ]);

  const best = byProduct.sort((a, b) => b._count - a._count).slice(0, 10);
  const ids = best.map((p) => p.productId);
  const [products, byColor] = await Promise.all([
    db.product.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        name: true,
        category: true,
        colors: true,
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
      },
    }),
    db.sale.groupBy({
      by: ["productId", "colorId", "colorName"],
      where: { productId: { in: ids }, colorName: { not: null } },
      _count: true,
    }),
  ]);
  const productById = new Map(products.map((p) => [p.id, p]));

  /** The product's colors, best selling first. Counted by today's name, which a deleted color keeps from its sales. */
  function colorsSold(product: (typeof products)[number]) {
    const counts = new Map<string, number>();
    for (const row of byColor.filter((r) => r.productId === product.id)) {
      const name = product.colors.find((c) => c.id === row.colorId)?.name ?? row.colorName!;
      counts.set(name, (counts.get(name) ?? 0) + row._count);
    }
    return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  }

  return {
    today: todaySales,
    week,
    month,
    days: Array.from({ length: 7 }, (_, i) => {
      const day = addDays(firstDay, i);
      const next = addDays(day, 1);
      const rows = weekRows.filter((s) => s.createdAt >= day && s.createdAt < next);
      return { day, count: rows.length, revenue: rows.reduce((sum, s) => sum + s.price, 0) };
    }),
    topProducts: best.flatMap(({ productId, _count, _sum }) => {
      const product = productById.get(productId);
      return product
        ? [
            {
              id: productId,
              name: product.name,
              image: product.images[0]?.url ?? null,
              iconKey: product.category.iconKey,
              count: _count,
              revenue: _sum.price ?? 0,
              colors: colorsSold(product),
            },
          ]
        : [];
    }),
    staff: byStaff
      .map((s) => ({ username: s.soldBy, count: s._count, revenue: s._sum.price ?? 0 }))
      .sort((a, b) => b.revenue - a.revenue),
    recent,
  };
}
