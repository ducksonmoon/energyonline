"use client";

import { useState } from "react";
import { SectionTitle } from "@/components/admin/ui";
import { formatToman, toFa } from "@/lib/format";

type Day = { name: string; label: string; count: number; revenue: number };

/** Sales per day as bars. Pointing at a day, or tapping it, writes it out; today is written out at first. */
export function WeekChart({ days }: { days: Day[] }) {
  const [selected, setSelected] = useState(days.length - 1);
  const highest = Math.max(1, ...days.map((d) => d.count));
  const line = (d: Day) => `${d.label}: ${toFa(d.count)} فروش، ${formatToman(d.revenue)}`;

  return (
    <section aria-label="فروش ۷ روز اخیر">
      <SectionTitle
        note={
          <span aria-live="polite" className="text-[15px] text-ink-mid">
            {line(days[selected])}
          </span>
        }
      >
        فروش ۷ روز اخیر
      </SectionTitle>
      <div className="flex pt-4">
        {days.map((day, i) => (
          <button
            key={day.label}
            type="button"
            aria-pressed={i === selected}
            aria-label={line(day)}
            onClick={() => setSelected(i)}
            onMouseEnter={() => setSelected(i)}
            onFocus={() => setSelected(i)}
            className="group flex min-w-0 flex-1 flex-col"
          >
            <span className="flex h-[190px] w-full flex-col items-center justify-end gap-1 border-b border-ink">
              <span className="font-extrabold leading-normal">{toFa(day.count)}</span>
              <span
                className={`w-6 rounded-t-shop-inner ${i === selected ? "bg-ink" : "bg-[#8f8d87]"}`}
                style={{ height: `${(day.count / highest) * 150}px` }}
              />
            </span>
            <span className={`w-full truncate pt-1.5 text-center text-[13px] ${i === selected ? "font-bold" : "text-ink-soft"}`}>
              {day.name}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
