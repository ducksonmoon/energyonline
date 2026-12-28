"use client";

import { useState } from "react";
import { saveSettings, type SettingsInput } from "@/app/admin/(dashboard)/settings/actions";
import { SaveBar } from "@/components/admin/SaveBar";
import { areaClass, Choice, Field, inputClass, PageHead, SettingsRow, SwitchRow } from "@/components/admin/ui";
import { useChanges } from "@/components/admin/useChanges";
import { useSave } from "@/components/admin/useSave";

const COLORS = [
  { hex: "#f4c81a", name: "زرد" },
  { hex: "#b9d3e8", name: "آبی" },
  { hex: "#c7d9b7", name: "سبز" },
  { hex: "#f3b8a2", name: "هلویی" },
  { hex: "#e6e3dc", name: "خاکستری" },
];
const HEX = /^#[0-9a-f]{6}$/i;

/** Black text sits on the accent color everywhere, so a dark one would make the shop unreadable. */
function tooDark(hex: string): boolean {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b < 110;
}

type TextKey = {
  [K in keyof SettingsInput]: SettingsInput[K] extends string ? K : never;
}[keyof SettingsInput];

export function SettingsForm({ settings }: { settings: SettingsInput }) {
  const { draft, dirty, change, reset } = useChanges(settings);
  const [pending, save] = useSave();

  const color = draft.accentColor;
  const colorError = !HEX.test(color)
    ? "کد رنگ باید مثل #F4C81A باشه"
    : tooDark(color)
      ? "این رنگ تیره‌ست و نوشته مشکی روش خونده نمی‌شه"
      : null;

  const text = (key: TextKey, label: string, ltr = false, hint?: string) => (
    <Field key={key} label={label} hint={hint}>
      <input
        value={draft[key]}
        onChange={(e) => change({ [key]: e.target.value })}
        dir={ltr ? "ltr" : undefined}
        className={`${inputClass} ${ltr ? "text-right" : ""}`}
      />
    </Field>
  );

  return (
    <>
      <PageHead title="تنظیمات" back="/admin/more" />
      <div className="max-lg:-mt-6 max-lg:*:first:border-t-0">
        <SettingsRow title="فروش آنلاین" help="برای وقتی که موقتا نمی‌تونی سفارش‌های سایت رو جواب بدی.">
          <SwitchRow
            label="سفارش از سایت"
            note={draft.salesPaused ? "متوقفه. مشتری محصولات رو می‌بینه ولی نمی‌تونه سفارش بده." : "بازه."}
            checked={!draft.salesPaused}
            onChange={(on) => change({ salesPaused: !on })}
          />
          {draft.salesPaused && (
            <Field label="پیامی که مشتری به جای دکمه سفارش می‌بینه">
              <textarea
                value={draft.salesPausedMessage}
                onChange={(e) => change({ salesPausedMessage: e.target.value })}
                rows={3}
                className={areaClass}
              />
            </Field>
          )}
        </SettingsRow>

        <SettingsRow title="ظاهر سایت" help="رنگ تاکیدی روی انتخاب‌ها، سبد و همین پنل دیده می‌شه.">
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">رنگ تاکیدی</span>
            <div role="group" aria-label="رنگ تاکیدی" className="flex flex-wrap gap-2">
              {COLORS.map(({ hex, name }) => {
                const on = hex === color.toLowerCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    aria-pressed={on}
                    aria-label={name}
                    onClick={() => change({ accentColor: hex })}
                    className={`size-12 rounded-shop border-2 p-1 ${on ? "border-ink" : "border-edge"}`}
                  >
                    <span className="block size-full rounded-shop-inner" style={{ background: hex }} />
                  </button>
                );
              })}
              <input
                dir="ltr"
                value={color}
                onChange={(e) => change({ accentColor: e.target.value.trim() })}
                aria-label="کد رنگ"
                aria-invalid={!!colorError || undefined}
                className={`${inputClass} max-w-[120px]`}
              />
            </div>
            {colorError && <span className="text-[13px] text-sale">{colorError}</span>}
          </div>
          <Choice
            label="تراکم محصولات"
            value={draft.gridDensity}
            onChange={(gridDensity) => change({ gridDensity })}
            options={[
              { value: "comfortable", label: "راحت" },
              { value: "compact", label: "فشرده" },
            ]}
          />
        </SettingsRow>

        <SettingsRow title="آدرس و نقشه" help="پایین سایت، روی نقشه و توی اطلاعاتی که گوگل از فروشگاه می‌خونه.">
          <div className="grid gap-[18px] sm:grid-cols-[160px_1fr]">
            {text("city", "شهر")}
            {text("address", "آدرس")}
          </div>
          {text("mapUrl", "لینک گوگل مپ", true)}
          <div className="grid grid-cols-2 gap-[18px] sm:max-w-[380px]">
            <Coordinate label="عرض جغرافیایی" value={draft.mapLat} onChange={(mapLat) => change({ mapLat })} />
            <Coordinate label="طول جغرافیایی" value={draft.mapLng} onChange={(mapLng) => change({ mapLng })} />
          </div>
        </SettingsRow>

        <SettingsRow title="ساعت کاری" help="همون‌طور که می‌نویسی نشون داده می‌شه. اگه مثل «۱۰ تا ۲۱» باشه گوگل هم می‌فهمه.">
          <div className="grid gap-[18px] sm:grid-cols-3">
            {text("hoursWeekday", "شنبه تا چهارشنبه")}
            {text("hoursThursday", "پنج‌شنبه")}
            {text("hoursFriday", "جمعه")}
          </div>
        </SettingsRow>

        <SettingsRow title="راه‌های تماس" help="سفارش‌ها به همین اینستاگرام می‌ره.">
          <div className="grid gap-[18px] sm:grid-cols-2">
            {text("phone", "تلفن فروشگاه", true)}
            {text("phoneTurkey", "تلفن سفارش از ترکیه", true)}
            {text("instagramHandle", "آیدی اینستاگرام", true)}
            {text("telegramHandle", "آیدی تلگرام", true)}
          </div>
        </SettingsRow>
      </div>

      <SaveBar
        dirty={dirty}
        pending={pending}
        error={colorError}
        onCancel={reset}
        onSave={() => save(() => saveSettings(draft), "تنظیمات ذخیره شد", reset)}
      />
    </>
  );
}

/** Keeps the text as it is typed: "36." is on its way to a number but not one yet. */
function Coordinate({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <Field label={label}>
      <input
        dir="ltr"
        inputMode="decimal"
        value={typed ?? String(value)}
        onChange={(e) => {
          setTyped(e.target.value);
          onChange(e.target.value.trim() === "" ? NaN : Number(e.target.value));
        }}
        onBlur={() => setTyped(null)}
        className={`${inputClass} text-right`}
      />
    </Field>
  );
}
