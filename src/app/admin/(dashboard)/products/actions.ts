"use server";

import { z } from "zod";
import { revalidateStorefront } from "@/lib/revalidate";
import { randomUUID } from "crypto";
import { writeFile, mkdir, unlink } from "fs/promises";
import path from "path";
import { db } from "@/lib/db";
import type { ActionResult } from "@/lib/actionResult";
import { requireAdmin } from "@/lib/auth";
import { objectStorageEnabled, uploadObject, deleteObject, keyFromPublicUrl } from "@/lib/storage";
import { processProductImage } from "@/lib/image";
import { sizeKey } from "@/lib/sizes";

const price = z.coerce.number().int().positive();
const emptyIsNull = (value: unknown) => (value === "" || value == null ? null : value);
const json = (value: unknown) => {
  try {
    return typeof value === "string" ? JSON.parse(value) : undefined;
  } catch {
    return undefined;
  }
};

const productSchema = z
  .object({
    name: z.string().trim().min(1, "نام محصول رو وارد کن"),
    categoryId: z.string().min(1, "دسته‌بندی رو انتخاب کن"),
    // Optional: some inventory (a plain brand tee, an unlabeled surplus item)
    // has nothing worth writing beyond the name and photos.
    description: z.string().trim(),
    basePrice: price.catch(0).refine((p) => p > 0, "قیمت اصلی رو وارد کن"),
    discountPrice: z.preprocess(emptyIsNull, price.nullable()),
    flashPrice: z.preprocess(emptyIsNull, price.nullable()),
    isNew: z.string().optional().transform(Boolean),
    featuredInHero: z.string().optional().transform(Boolean),
    /** `was` is the stock the form was opened with; null for a size added in the form. */
    sizes: z.preprocess(
      json,
      z
        .array(
          z.object({
            size: z.string().trim().min(1),
            stock: z.number().int().min(0),
            was: z.number().int().min(0).nullable(),
          })
        )
        .min(1, "حداقل یک سایز اضافه کن")
        .refine((rows) => new Set(rows.map((r) => sizeKey(r.size))).size === rows.length, "یک سایز دو بار اومده")
    ),
    /** The photos in their order: the id of a saved one, or null for the next of the uploaded files. */
    photos: z.preprocess(json, z.array(z.string().nullable())),
  })
  .refine((p) => p.discountPrice == null || p.discountPrice < p.basePrice, "قیمت با تخفیف باید کمتر از قیمت اصلی باشه")
  .refine((p) => p.flashPrice == null || p.flashPrice < p.basePrice, "قیمت روز ویژه باید کمتر از قیمت اصلی باشه");

type ProductInput = z.infer<typeof productSchema>;

/** Checks the form and stores its new photos, before anything is written to the database: a storage failure must leave no half-saved product behind. */
async function readForm(
  productId: string,
  formData: FormData
): Promise<{ error: string } | { product: ProductInput; urls: string[] }> {
  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "اطلاعات فرم کامل نیست" };

  const files = formData.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  const imageError = validateImageFiles(files);
  if (imageError) return { error: imageError };

  try {
    return { product: parsed.data, urls: await saveUploadedImages(productId, files) };
  } catch (err) {
    console.error("Product image upload failed:", err);
    return { error: "آپلود عکس نشد و چیزی ذخیره نشده. دوباره امتحان کن، یا فعلا بدون عکس جدید ذخیره کن" };
  }
}

function productData({ name, categoryId, description, basePrice, discountPrice, flashPrice, isNew, featuredInHero }: ProductInput) {
  return { name, categoryId, description, basePrice, discountPrice, flashPrice, isNew, featuredInHero };
}

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function validateImageFiles(files: File[]): string | null {
  for (const file of files) {
    if (!ALLOWED_IMAGE_TYPES[file.type]) {
      return "فقط عکس jpg، png، webp یا gif می‌شه گذاشت";
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return "حجم هر عکس باید کمتر از ۵ مگابایت باشه";
    }
  }
  return null;
}

// Uploaded product photos go to object storage (see src/lib/storage.ts) —
// the app server's local disk isn't reliable for this: Next.js's static
// file serving doesn't pick up files written after the server process
// started, so anything saved to public/uploads/ during normal operation
// (as opposed to at build time) 404s until the next deploy restarts it.
// Local disk is kept only as a fallback for local dev when no bucket is
// configured, so `npm run dev` keeps working without real credentials.
async function saveUploadedImages(productId: string, files: File[]): Promise<string[]> {
  const real = files.filter((f) => f && f.size > 0);
  if (real.length === 0) return [];

  // Uploads run in parallel, not one-at-a-time: each one is a full network
  // round trip to object storage, so a sequential loop made adding a few
  // photos take the sum of every upload's latency instead of the slowest
  // one — easily enough to feel "really slow" or even trip nginx's
  // proxy_read_timeout on a handful of images. Promise.all preserves the
  // input order in its results regardless of which upload finishes first,
  // so image 1 stays the main photo either way.
  if (objectStorageEnabled) {
    return Promise.all(
      real.map(async (file) => {
        const rawBuffer = Buffer.from(await file.arrayBuffer());
        const { buffer, contentType, ext } = await processProductImage(rawBuffer, file.type);
        const filename = `${randomUUID()}${ext}`;
        return uploadObject(`products/${productId}/${filename}`, buffer, contentType);
      })
    );
  }

  const dir = path.join(process.cwd(), "public", "uploads", "products", productId);
  await mkdir(dir, { recursive: true });
  return Promise.all(
    real.map(async (file) => {
      const rawBuffer = Buffer.from(await file.arrayBuffer());
      const { buffer, ext } = await processProductImage(rawBuffer, file.type);
      const filename = `${randomUUID()}${ext}`;
      await writeFile(path.join(dir, filename), buffer);
      return `/uploads/products/${productId}/${filename}`;
    })
  );
}

async function deleteUploadedImage(url: string): Promise<void> {
  const key = keyFromPublicUrl(url);
  if (key) {
    await deleteObject(key).catch(() => {});
    return;
  }
  await unlink(path.join(process.cwd(), "public", url)).catch(() => {});
}

export async function createProduct(formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  // The photos' storage path needs the id, so it is not left to the database.
  const id = randomUUID();
  const form = await readForm(id, formData);
  if ("error" in form) return form;

  try {
    // A new product goes to the top of the list, where the shop's visitors look first.
    const first = await db.product.aggregate({ _min: { sortOrder: true } });
    await db.product.create({
      data: {
        id,
        ...productData(form.product),
        sortOrder: (first._min.sortOrder ?? 1) - 1,
        sizes: { create: form.product.sizes.map(({ size, stock }) => ({ size, stock })) },
        images: { create: form.urls.map((url, sortOrder) => ({ url, sortOrder })) },
      },
    });
  } catch (err) {
    console.error("Product create failed:", err);
    return { error: "محصول ذخیره نشد. دوباره امتحان کن" };
  }
  revalidateStorefront();
}

export async function updateProduct(id: string, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const form = await readForm(id, formData);
  if ("error" in form) return form;
  const { sizes, photos } = form.product;

  let removed: { url: string }[];
  try {
    removed = await db.$transaction(async (tx) => {
      const saved = await tx.product.update({
        where: { id },
        data: productData(form.product),
        include: { sizes: true, images: true },
      });

      await tx.productSize.deleteMany({ where: { productId: id, size: { notIn: sizes.map((s) => s.size) } } });
      for (const { size, stock, was } of sizes) {
        const row = saved.sizes.find((s) => s.size === size);
        // Something may have been sold since the form was opened. Applying the
        // change instead of the number keeps that sale out of the stock.
        const next = row && was != null ? Math.max(0, row.stock + stock - was) : stock;
        if (!row) await tx.productSize.create({ data: { productId: id, size, stock } });
        else if (next !== row.stock) await tx.productSize.update({ where: { id: row.id }, data: { stock: next } });
      }

      const gone = saved.images.filter((image) => !photos.includes(image.id));
      await tx.productImage.deleteMany({ where: { id: { in: gone.map((image) => image.id) } } });
      const urls = [...form.urls];
      for (const [sortOrder, imageId] of photos.entries()) {
        if (imageId) await tx.productImage.updateMany({ where: { id: imageId, productId: id }, data: { sortOrder } });
        else if (urls.length > 0) {
          await tx.productImage.create({ data: { productId: id, url: urls.shift()!, sortOrder } });
        }
      }
      return gone;
    });
  } catch (err) {
    console.error("Product update failed:", err);
    return { error: "تغییرات ذخیره نشد. دوباره امتحان کن" };
  }
  await Promise.all(removed.map((image) => deleteUploadedImage(image.url)));
  revalidateStorefront();
}

export async function deleteProduct(id: string): Promise<undefined> {
  await requireAdmin();
  const images = await db.productImage.findMany({ where: { productId: id } });
  await db.product.delete({ where: { id } });
  await Promise.all(images.map((image) => deleteUploadedImage(image.url)));
  revalidateStorefront();
}

/** Puts a product at the top of the shop's list. */
export async function moveProductFirst(id: string): Promise<undefined> {
  await requireAdmin();
  const first = await db.product.aggregate({ _min: { sortOrder: true } });
  await db.product.update({ where: { id }, data: { sortOrder: (first._min.sortOrder ?? 1) - 1 } });
  revalidateStorefront();
}
