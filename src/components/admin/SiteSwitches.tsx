"use client";

import { useOptimistic } from "react";
import { setSiteSwitch, type SiteSwitch } from "@/app/admin/(dashboard)/actions";
import { SwitchRow } from "@/components/admin/ui";
import { useSave } from "@/components/admin/useSave";
import { toFa } from "@/lib/format";
import { formatNearDay, formatTime } from "@/lib/jalali";

type Campaign = { on: boolean; endsAt: Date | null };

const until = ({ on, endsAt }: Campaign) =>
  !on ? "خاموشه" : endsAt ? `تا ${formatNearDay(endsAt)} ساعت ${formatTime(endsAt)}` : "زمان پایان نداره";

/** What is on for the shop's visitors right now. Every switch takes effect at once. */
export function SiteSwitches({
  orders,
  specialDay,
  countdown,
}: {
  orders: boolean;
  specialDay: Campaign & { products: number };
  countdown: Campaign;
}) {
  const [, save] = useSave();
  const [state, flip] = useOptimistic(
    { orders, specialDay: specialDay.on, countdown: countdown.on },
    (current, change: Partial<Record<SiteSwitch, boolean>>) => ({ ...current, ...change })
  );

  const change = (name: SiteSwitch) => (on: boolean) =>
    save(() => {
      flip({ [name]: on });
      return setSiteSwitch(name, on);
    }, null);

  const products = specialDay.products > 0 ? `${toFa(specialDay.products)} محصول قیمت ویژه داره` : "هنوز محصولی قیمت ویژه نداره";
  return (
    <div className="divide-y divide-line border-b border-line *:py-3">
      <SwitchRow
        label="سفارش از سایت"
        note={state.orders ? "بازه. مشتری از سبد توی دایرکت سفارش می‌ده." : "متوقفه. مشتری پیام توقف رو می‌بینه."}
        checked={state.orders}
        onChange={change("orders")}
      />
      <SwitchRow
        label="روز ویژه"
        note={`${until({ ...specialDay, on: state.specialDay })}، ${products}`}
        checked={state.specialDay}
        onChange={change("specialDay")}
      />
      <SwitchRow
        label="شمارش معکوس تخفیف‌ها"
        note={until({ ...countdown, on: state.countdown })}
        checked={state.countdown}
        onChange={change("countdown")}
      />
    </div>
  );
}
