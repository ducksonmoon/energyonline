"use client";

import { saveDiscounts } from "@/app/admin/(dashboard)/discounts/actions";
import { DateHourSelect } from "@/components/admin/DateHourSelect";
import { priceChanges, priceError, PriceTable, type PriceDrafts } from "@/components/admin/PriceTable";
import { SaveBar } from "@/components/admin/SaveBar";
import { PageHead, SwitchRow } from "@/components/admin/ui";
import { useChanges } from "@/components/admin/useChanges";
import { useSave } from "@/components/admin/useSave";
import type { AdminProduct } from "@/lib/adminProduct";

const NO_DRAFTS: PriceDrafts = {};

export function DiscountsForm({
  products,
  countdown,
}: {
  products: AdminProduct[];
  countdown: { showCountdown: boolean; discountEndsAt: Date | null };
}) {
  const { draft, dirty, change, reset } = useChanges({ ...countdown, drafts: NO_DRAFTS });
  const [pending, save] = useSave();
  const prices = priceChanges(products, "discountPrice", draft.drafts);
  const { showCountdown, discountEndsAt } = draft;

  return (
    <>
      <PageHead title="تخفیف‌ها" back="/admin/more" />

      <div className="grid items-center gap-x-10 gap-y-3 border-line max-lg:-mt-2 lg:grid-cols-2 lg:border-y lg:py-3.5">
        <SwitchRow
          label="شمارش معکوس تخفیف‌ها"
          note="بالای لیست محصولات، تا وقتی چیزی تخفیف داره."
          checked={showCountdown}
          onChange={(on) => change({ showCountdown: on })}
        />
        <DateHourSelect label="پایان شمارش" value={discountEndsAt} onChange={(at) => change({ discountEndsAt: at })} />
      </div>

      <PriceTable
        title="قیمت با تخفیف"
        column="قیمت با تخفیف"
        placeholder="بدون تخفیف"
        percents={[10, 15, 20, 30, 50]}
        products={products}
        field="discountPrice"
        drafts={draft.drafts}
        onChange={(drafts) => change({ drafts })}
      />

      <SaveBar
        dirty={dirty && (prices.length > 0 || JSON.stringify({ showCountdown, discountEndsAt }) !== JSON.stringify(countdown))}
        pending={pending}
        error={priceError(products, draft.drafts)}
        onCancel={reset}
        onSave={() => save(() => saveDiscounts({ showCountdown, discountEndsAt, prices }), "تخفیف‌ها ذخیره شد", reset)}
      />
    </>
  );
}
