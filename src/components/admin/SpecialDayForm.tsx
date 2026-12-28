"use client";

import { saveSpecialDay } from "@/app/admin/(dashboard)/special-offer/actions";
import { DateHourSelect } from "@/components/admin/DateHourSelect";
import { priceChanges, priceError, PriceTable, type PriceDrafts } from "@/components/admin/PriceTable";
import { SaveBar } from "@/components/admin/SaveBar";
import { Field, inputClass, PageHead, SwitchRow } from "@/components/admin/ui";
import { useChanges } from "@/components/admin/useChanges";
import { useSave } from "@/components/admin/useSave";
import type { AdminProduct } from "@/lib/adminProduct";
import { toFa } from "@/lib/format";
import { formatNearDay, formatTime } from "@/lib/jalali";

type Campaign = {
  flashSaleEnabled: boolean;
  flashSaleEndsAt: Date | null;
  flashSaleTitle: string;
  flashSaleSubtitle: string;
  flashSaleBannerText: string;
};
const NO_DRAFTS: PriceDrafts = {};

export function SpecialDayForm({ products, campaign }: { products: AdminProduct[]; campaign: Campaign }) {
  const { draft, dirty, change, reset } = useChanges({ ...campaign, drafts: NO_DRAFTS });
  const [pending, save] = useSave();
  const { drafts, ...fields } = draft;
  const prices = priceChanges(products, "flashPrice", drafts);
  const count = products.filter((p) => (p.id in drafts ? drafts[p.id] : p.flashPrice) != null).length;
  const { flashSaleEnabled: on, flashSaleEndsAt: endsAt } = fields;

  const state = !campaign.flashSaleEnabled
    ? "پیش‌نمایش، هنوز روی سایت نیست"
    : campaign.flashSaleEndsAt
      ? `روی سایته، تا ${formatNearDay(campaign.flashSaleEndsAt)} ساعت ${formatTime(campaign.flashSaleEndsAt)}`
      : "روشنه ولی زمان پایان نداره";

  return (
    <>
      <PageHead title="روز ویژه" back="/admin/more" />

      <div className="overflow-hidden rounded-shop border border-line">
        <div className="flex min-h-11 items-center justify-center bg-sale px-4 py-2 text-center text-sm font-semibold text-white">
          {fields.flashSaleBannerText || "متن بنر بالای سایت"}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 px-5 py-[18px]">
          <div>
            <div className="text-[26px] font-extrabold leading-normal text-sale">{fields.flashSaleTitle || "عنوان بزرگ"}</div>
            <div className="text-ink-mid">{fields.flashSaleSubtitle}</div>
          </div>
          <span className="text-[13px] text-ink-soft">{state}</span>
        </div>
      </div>

      <div className="grid gap-x-6 gap-y-4 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <SwitchRow
            label="روز ویژه روشن باشه"
            note={
              count > 0
                ? `بنر بالای سایت، بخش ویژه و قیمت ویژه ${toFa(count)} محصول فعال می‌شه.`
                : "اول پایین برای چند محصول قیمت ویژه بذار."
            }
            checked={on}
            onChange={(flashSaleEnabled) => change({ flashSaleEnabled })}
          />
        </div>
        <Field label="متن بنر بالای سایت">
          <input
            value={fields.flashSaleBannerText}
            onChange={(e) => change({ flashSaleBannerText: e.target.value })}
            className={inputClass}
          />
        </Field>
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-sm font-semibold">پایان</span>
          <DateHourSelect label="پایان روز ویژه" value={endsAt} onChange={(at) => change({ flashSaleEndsAt: at })} />
        </div>
        <Field label="عنوان بزرگ">
          <input
            value={fields.flashSaleTitle}
            onChange={(e) => change({ flashSaleTitle: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field label="توضیح کوتاه">
          <input
            value={fields.flashSaleSubtitle}
            onChange={(e) => change({ flashSaleSubtitle: e.target.value })}
            className={inputClass}
          />
        </Field>
      </div>

      <PriceTable
        title="محصولات روز ویژه"
        column="قیمت روز ویژه"
        placeholder="خارج از روز ویژه"
        percents={[20, 30, 40, 50, 70]}
        products={products}
        field="flashPrice"
        drafts={drafts}
        onChange={(next) => change({ drafts: next })}
      />

      <SaveBar
        dirty={dirty}
        pending={pending}
        error={priceError(products, drafts)}
        onCancel={reset}
        onSave={() => save(() => saveSpecialDay({ ...fields, prices }), "روز ویژه ذخیره شد", reset)}
      />
    </>
  );
}
