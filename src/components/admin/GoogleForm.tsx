"use client";

import { saveGoogleSettings } from "@/app/admin/(dashboard)/google/actions";
import { SaveBar } from "@/components/admin/SaveBar";
import { areaClass, Field, inputClass, SectionTitle } from "@/components/admin/ui";
import { useChanges } from "@/components/admin/useChanges";
import { useSave } from "@/components/admin/useSave";
import { toFa } from "@/lib/format";

/** Longer texts are cut off in the results. */
const TITLE_LENGTH = 60;
const DESCRIPTION_LENGTH = 160;

export function GoogleForm({
  settings,
  domain,
}: {
  settings: { siteTitle: string; siteDescription: string; googleVerification: string };
  domain: string | null;
}) {
  const { draft, dirty, change, reset } = useChanges(settings);
  const [pending, save] = useSave();
  const long = (text: string, max: number) =>
    text.length > max ? `${toFa(text.length)} حرفه. گوگل حدود ${toFa(max)} حرف اول رو نشون می‌ده` : undefined;

  return (
    <section aria-label="صفحه اصلی توی نتیجه‌ها" className="flex min-w-0 flex-col gap-[18px]">
      <SectionTitle>صفحه اصلی توی نتیجه‌ها</SectionTitle>
      <div className="rounded-shop bg-tile px-[18px] py-4">
        {domain && (
          <div dir="ltr" className="text-right text-[13px] text-ink-mid">
            {domain}
          </div>
        )}
        <div className="text-lg font-bold">{draft.siteTitle}</div>
        <div className="line-clamp-3 text-sm text-ink-mid">{draft.siteDescription}</div>
      </div>
      <Field label="عنوان سایت" hint={long(draft.siteTitle, TITLE_LENGTH)}>
        <input
          value={draft.siteTitle}
          onChange={(e) => change({ siteTitle: e.target.value })}
          className={inputClass}
        />
      </Field>
      <Field label="توضیح سایت" hint={long(draft.siteDescription, DESCRIPTION_LENGTH)}>
        <textarea
          value={draft.siteDescription}
          onChange={(e) => change({ siteDescription: e.target.value })}
          rows={3}
          className={areaClass}
        />
      </Field>
      <Field label="کد تایید سرچ کنسول گوگل" hint="خود کد یا کل تگ meta که گوگل می‌ده">
        <input
          dir="ltr"
          value={draft.googleVerification}
          onChange={(e) => change({ googleVerification: e.target.value })}
          placeholder="google-site-verification"
          className={inputClass}
        />
      </Field>
      <SaveBar
        dirty={dirty}
        pending={pending}
        onCancel={reset}
        onSave={() => save(() => saveGoogleSettings(draft), "ذخیره شد", reset)}
      />
    </section>
  );
}
