"use client";

import { daysText, useCountdown } from "@/lib/useCountdown";

/** One line above the list while the current discounts have an end date. */
export function DiscountCountdown({ endsAt, onShow }: { endsAt: Date; onShow: () => void }) {
  const { text, expired } = useCountdown(endsAt, daysText);
  if (expired) return null;

  return (
    <div className="flex flex-wrap items-center gap-x-3 text-sm lg:text-[15px]">
      <span>
        تخفیف‌های فعلی تا <strong className="text-sale">{text ?? "…"}</strong> دیگر.
      </span>
      <button type="button" onClick={onShow} className="h-11 underline underline-offset-4">
        دیدن تخفیف‌ها
      </button>
    </div>
  );
}
