"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { createCategory, deleteCategory, saveCategories } from "@/app/admin/(dashboard)/categories/actions";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { SaveBar } from "@/components/admin/SaveBar";
import { Field, iconButton, inputClass, PageHead, primaryButton, SectionTitle, selectClass, Thumb } from "@/components/admin/ui";
import { useChanges } from "@/components/admin/useChanges";
import { useSave } from "@/components/admin/useSave";
import { toFa } from "@/lib/format";
import { FALLBACK_ICON_KEY, ICON_OPTIONS } from "@/lib/icons";

type Category = { id: string; label: string; iconKey: string; count: number; image: string | null };
type Edit = { label: string; iconKey: string };

const EMPTY = { label: "", key: "", iconKey: FALLBACK_ICON_KEY };

export function CategoriesManager({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [pending, save] = useSave();
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [fresh, setFresh] = useState(EMPTY);
  const { draft, dirty, change, reset } = useChanges({
    order: categories.map((c) => c.id),
    edits: {} as Record<string, Edit>,
  });

  // Categories added or deleted in the meantime are followed; the rest keeps the drafted order.
  const rank = (c: Category) => (draft.order.includes(c.id) ? draft.order.indexOf(c.id) : categories.length);
  const rows = [...categories].sort((a, b) => rank(a) - rank(b)).map((c) => ({ ...c, ...draft.edits[c.id] }));

  const edit = ({ id, label, iconKey }: Category, next: Partial<Edit>) =>
    change({ edits: { ...draft.edits, [id]: { label, iconKey, ...next } } });
  function move(index: number, step: number) {
    const order = rows.map((r) => r.id);
    order.splice(index + step, 0, ...order.splice(index, 1));
    change({ order });
  }

  return (
    <>
      <PageHead title="دسته‌بندی‌ها" back="/admin/more" />

      <div className="max-w-[820px]">
        <p className="pb-3 text-sm text-ink-soft">
          ترتیب همین لیست توی فروشگاه دیده می‌شه. «نوع» اندازه لباس روی رگال و سایزهای پیشنهادی رو مشخص می‌کنه.
        </p>
        <ul>
          {rows.map((c, i) => (
            <li key={c.id} className="flex items-center gap-3 border-t border-line py-2.5">
              <Thumb src={c.image} iconKey={c.iconKey} />
              <div className="grid min-w-0 flex-1 items-center gap-x-4 gap-y-1.5 lg:grid-cols-[1fr_160px_140px]">
                <input
                  value={c.label}
                  onChange={(e) => edit(c, { label: e.target.value })}
                  aria-label={`عنوان ${categories.find((x) => x.id === c.id)?.label}`}
                  className={`${inputClass} font-semibold`}
                />
                <TypeSelect label={`نوع ${c.label}`} value={c.iconKey} onChange={(iconKey) => edit(c, { iconKey })} />
                <span className="text-[13px] text-ink-soft">
                  {c.count > 0 ? `${toFa(c.count)} محصول` : "خالیه، توی سایت نیست"}
                </span>
              </div>
              <div className="flex flex-none flex-col lg:flex-row">
                <button
                  type="button"
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                  aria-label={`${c.label} بره بالاتر`}
                  className={iconButton}
                >
                  <ArrowUp aria-hidden="true" size={20} strokeWidth={1.8} />
                </button>
                <button
                  type="button"
                  disabled={i === rows.length - 1}
                  onClick={() => move(i, 1)}
                  aria-label={`${c.label} بره پایین‌تر`}
                  className={iconButton}
                >
                  <ArrowDown aria-hidden="true" size={20} strokeWidth={1.8} />
                </button>
              </div>
              <button type="button" onClick={() => setDeleting(c)} aria-label={`حذف ${c.label}`} className={`${iconButton} -mx-2`}>
                <Trash2 aria-hidden="true" size={19} strokeWidth={1.8} />
              </button>
            </li>
          ))}
        </ul>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            save(() => createCategory(fresh), `دسته‌بندی «${fresh.label.trim()}» اضافه شد`, () => setFresh(EMPTY));
          }}
          className="flex flex-col gap-4 border-t border-line py-6"
        >
          <SectionTitle>دسته‌بندی جدید</SectionTitle>
          <div className="grid items-start gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
            <Field label="عنوان فارسی">
              <input
                value={fresh.label}
                onChange={(e) => setFresh({ ...fresh, label: e.target.value })}
                placeholder="اکسسوری"
                className={inputClass}
              />
            </Field>
            <Field label="کلید انگلیسی" hint="آدرس صفحه‌اش می‌شه و بعدا عوض نمی‌شه">
              <input
                dir="ltr"
                value={fresh.key}
                onChange={(e) => setFresh({ ...fresh, key: e.target.value.toLowerCase().replace(/\s+/g, "-") })}
                placeholder="accessories"
                className={inputClass}
              />
            </Field>
            <Field label="نوع">
              <TypeSelect value={fresh.iconKey} onChange={(iconKey) => setFresh({ ...fresh, iconKey })} />
            </Field>
            <button
              type="submit"
              disabled={pending || !fresh.label.trim() || !fresh.key.trim()}
              className={`${primaryButton} sm:mt-[26px]`}
            >
              افزودن
            </button>
          </div>
        </form>
      </div>

      <SaveBar
        dirty={dirty}
        pending={pending}
        error={rows.some((c) => !c.label.trim()) ? "عنوان دسته‌بندی خالیه" : null}
        onCancel={reset}
        onSave={() =>
          save(
            () => saveCategories(rows.map(({ id, label, iconKey }) => ({ id, label, iconKey }))),
            "دسته‌بندی‌ها ذخیره شد",
            reset
          )
        }
      />

      {deleting &&
        (deleting.count > 0 ? (
          <ConfirmDialog
            title={`«${deleting.label}» هنوز محصول داره`}
            confirm="دیدن محصولات"
            onClose={() => setDeleting(null)}
            onConfirm={() => router.push("/admin/products")}
          >
            اول {toFa(deleting.count)} محصولش رو به یک دسته دیگه ببر یا حذف کن.
          </ConfirmDialog>
        ) : (
          <ConfirmDialog
            title={`دسته‌بندی «${deleting.label}» حذف بشه؟`}
            confirm="حذف دسته‌بندی"
            pending={pending}
            onClose={() => setDeleting(null)}
            onConfirm={() => save(() => deleteCategory(deleting.id), "دسته‌بندی حذف شد", () => setDeleting(null))}
          >
            محصولی توش نیست و چیز دیگه‌ای پاک نمی‌شه.
          </ConfirmDialog>
        ))}
    </>
  );
}

function TypeSelect({ label, value, onChange }: { label?: string; value: string; onChange: (value: string) => void }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={selectClass}>
      {ICON_OPTIONS.map((o) => (
        <option key={o.key} value={o.key}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
