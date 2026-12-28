"use client";

import type { ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { saveSiteTexts } from "@/app/admin/(dashboard)/texts/actions";
import { SaveBar } from "@/components/admin/SaveBar";
import { areaClass, iconButton, inputClass, lineAreaClass, PageHead, secondaryButton, SettingsRow } from "@/components/admin/ui";
import { useChanges } from "@/components/admin/useChanges";
import { useSave } from "@/components/admin/useSave";
import { parseNumber, toFa } from "@/lib/format";
import type { SiteTexts } from "@/lib/siteTexts";

type ListKey = "faqs" | "steps" | "facts" | "sizeGuide";
type Row<K extends ListKey> = SiteTexts[K][number];

export function TextsForm({ texts }: { texts: SiteTexts }) {
  const { draft, dirty, change, reset } = useChanges(texts);
  const [pending, save] = useSave();

  /** The rows of one list, each with a button that takes it out, and one more button for a new row. */
  function list<K extends ListKey>(
    key: K,
    name: string,
    empty: Row<K>,
    max: number,
    fields: (row: Row<K>, set: (row: Row<K>) => void, label: string) => ReactNode
  ) {
    const rows = draft[key] as Row<K>[];
    const put = (next: Row<K>[]) => change({ [key]: next } as Partial<SiteTexts>);
    return (
      <>
        {rows.map((row, i) => (
          <div key={i} className="flex items-start gap-1">
            <div className="min-w-0 flex-1">
              {fields(row, (next) => put(rows.map((r, j) => (j === i ? next : r))), `${name} ${toFa(i + 1)}`)}
            </div>
            <button
              type="button"
              onClick={() => put(rows.filter((_, j) => j !== i))}
              aria-label={`حذف ${name} ${toFa(i + 1)}`}
              className={`${iconButton} -ml-3 mt-0.5`}
            >
              <Trash2 aria-hidden="true" size={19} strokeWidth={1.8} />
            </button>
          </div>
        ))}
        {rows.length < max && (
          <div>
            <button type="button" onClick={() => put([...rows, empty])} className={secondaryButton}>
              {name} جدید
            </button>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <PageHead title="متن‌های سایت" back="/admin/more" />
      <div className="max-lg:-mt-6 max-lg:*:first:border-t-0">
        <SettingsRow title="پرسش‌های متداول" help="پایین صفحه اصلی دیده می‌شه و گوگل هم می‌خونتش.">
          {list("faqs", "پرسش", { q: "", a: "" }, 20, (row, set, label) => (
            <div className="flex flex-col gap-2">
              <input
                value={row.q}
                onChange={(e) => set({ ...row, q: e.target.value })}
                aria-label={label}
                placeholder="پرسش"
                className={`${inputClass} font-semibold`}
              />
              <textarea
                value={row.a}
                onChange={(e) => set({ ...row, a: e.target.value })}
                aria-label={`پاسخ ${label}`}
                placeholder="پاسخ"
                rows={2}
                className={areaClass}
              />
            </div>
          ))}
        </SettingsRow>

        <SettingsRow title="قدم‌های سفارش" help="وقتی سفارش از سایت بازه، کنار پرسش‌ها نشون داده می‌شه.">
          {list("steps", "قدم", "", 6, (row, set, label) => (
            <textarea value={row} onChange={(e) => set(e.target.value)} aria-label={label} rows={1} className={lineAreaClass} />
          ))}
        </SettingsRow>

        <SettingsRow title="نکته‌های صفحه محصول" help="زیر دکمه خرید هر محصول، مثل اصالت و شرایط بازگشت.">
          {list("facts", "نکته", { title: "", text: "" }, 6, (row, set, label) => (
            <div className="grid gap-2 sm:grid-cols-[200px_1fr]">
              <input
                value={row.title}
                onChange={(e) => set({ ...row, title: e.target.value })}
                aria-label={`عنوان ${label}`}
                placeholder="عنوان"
                className={`${inputClass} font-semibold`}
              />
              <textarea
                value={row.text}
                onChange={(e) => set({ ...row, text: e.target.value })}
                aria-label={`متن ${label}`}
                placeholder="توضیح"
                rows={1}
                className={lineAreaClass}
              />
            </div>
          ))}
        </SettingsRow>

        <SettingsRow title="راهنمای سایز" help="اندازه‌ها به سانتی‌متر، توی صفحه هر لباس. برای کفش و اکسسوری نشون داده نمی‌شه.">
          {draft.sizeGuide.length > 0 && (
            <div aria-hidden="true" className="-mb-3 grid grid-cols-4 gap-2 pl-10 text-[13px] font-semibold text-ink-mid">
              <span>سایز</span>
              <span>سینه</span>
              <span>کمر</span>
              <span>قد</span>
            </div>
          )}
          {list("sizeGuide", "سایز", { size: "", chest: 0, waist: 0, length: 0 }, 12, (row, set, label) => (
            <div className="grid grid-cols-4 gap-2">
              <input
                value={row.size}
                onChange={(e) => set({ ...row, size: e.target.value })}
                aria-label={label}
                className={`${inputClass} font-bold`}
              />
              {(["chest", "waist", "length"] as const).map((part) => (
                <input
                  key={part}
                  value={row[part] ? toFa(row[part]) : ""}
                  onChange={(e) => set({ ...row, [part]: Math.min(300, parseNumber(e.target.value) ?? 0) })}
                  inputMode="numeric"
                  aria-label={`${{ chest: "سینه", waist: "کمر", length: "قد" }[part]} ${row.size || label}`}
                  className={inputClass}
                />
              ))}
            </div>
          ))}
        </SettingsRow>

        <SettingsRow title="شعار پایین سایت" help="زیر لوگو، پایین همه صفحه‌ها.">
          <input
            value={draft.tagline}
            onChange={(e) => change({ tagline: e.target.value })}
            aria-label="شعار پایین سایت"
            className={inputClass}
          />
        </SettingsRow>
      </div>

      <SaveBar
        dirty={dirty}
        pending={pending}
        onCancel={reset}
        onSave={() => save(() => saveSiteTexts(draft), "متن‌ها ذخیره شد", reset)}
      />
    </>
  );
}
