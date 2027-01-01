import { Plus, X } from "lucide-react";
import { iconButton } from "@/components/admin/ui";
import { ProductPhoto } from "@/components/storefront/ProductPhoto";
import { toFa } from "@/lib/format";

/** Saved photos have an id; new ones carry their file until the form is saved. */
export type Photo = { id: string; url: string; file?: File };

export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

/** The photo itself. A new one is a local file, which next/image cannot load. */
export function FormPhoto({ photo, alt, iconKey, sizes }: { photo?: Photo; alt: string; iconKey: string; sizes: string }) {
  return photo?.file ? (
    // eslint-disable-next-line @next/next/no-img-element -- see above
    <img src={photo.url} alt={alt} className="photo-blend size-full object-contain p-[7%]" />
  ) : (
    <ProductPhoto src={photo?.url ?? null} alt={alt} iconKey={iconKey} sizes={sizes} />
  );
}

/** The photos of a product, or of one of its colors, in their order. */
export function ProductPhotos({
  photos,
  iconKey,
  busy,
  error,
  onAdd,
  onChange,
}: {
  photos: Photo[];
  iconKey: string;
  /** New photos are being made smaller. */
  busy: boolean;
  error: string | null;
  onAdd: (files: File[]) => void;
  onChange: (photos: Photo[]) => void;
}) {
  return (
    <>
      <ul className="grid max-w-[560px] grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-2.5">
        {photos.map((photo, i) => (
          <li key={photo.id} className="relative aspect-[3/4] overflow-hidden rounded-shop bg-tile">
            <FormPhoto photo={photo} alt={`عکس ${toFa(i + 1)}`} iconKey={iconKey} sizes="140px" />
            {i === 0 ? (
              <span className="absolute bottom-2 right-2 rounded-shop-inner bg-white px-2 text-xs font-semibold leading-6">
                عکس اصلی
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onChange([photo, ...photos.filter((p) => p !== photo)])}
                aria-label={`عکس ${toFa(i + 1)} بیاد اول`}
                className="absolute bottom-0 right-0 flex h-11 items-end px-2 pb-2"
              >
                <span className="rounded-shop-inner bg-white px-2 text-xs font-semibold leading-6">بیاد اول</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onChange(photos.filter((p) => p !== photo))}
              aria-label={`حذف عکس ${toFa(i + 1)}`}
              className={`absolute left-0 top-0 ${iconButton}`}
            >
              <span className="flex size-7 items-center justify-center rounded-shop-inner bg-white">
                <X aria-hidden="true" size={15} strokeWidth={2} />
              </span>
            </button>
          </li>
        ))}
        <li>
          <label className="flex aspect-[3/4] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-shop border border-dashed border-field text-center text-sm font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
            <Plus aria-hidden="true" size={22} strokeWidth={1.8} />
            {busy ? "در حال آماده‌کردن…" : "افزودن عکس"}
            <input
              type="file"
              accept={PHOTO_TYPES.join()}
              multiple
              disabled={busy}
              onChange={(e) => {
                onAdd(Array.from(e.target.files ?? []));
                e.target.value = "";
              }}
              className="sr-only"
            />
          </label>
        </li>
      </ul>
      {error && (
        <p role="alert" className="pt-2 text-[13px] text-sale">
          {error}
        </p>
      )}
    </>
  );
}
