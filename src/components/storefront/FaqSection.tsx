import { ChevronDown } from "lucide-react";
import type { SiteTexts } from "@/lib/siteTexts";

export function FaqSection({ faqs }: { faqs: SiteTexts["faqs"] }) {
  if (faqs.length === 0) return null;
  return (
    <section>
      <h2 className="mb-2 text-xl font-extrabold leading-normal lg:text-[26px]">پرسش‌های متداول</h2>
      {faqs.map(({ q, a }) => (
        <details key={q} className="fold border-b border-line">
          <summary className="flex min-h-14 items-center justify-between gap-3 text-[15px] font-semibold">
            {q}
            <ChevronDown aria-hidden="true" size={18} strokeWidth={1.6} />
          </summary>
          <p className="max-w-[62ch] pb-[18px] text-sm whitespace-pre-line leading-[1.9] text-ink-mid">{a}</p>
        </details>
      ))}
    </section>
  );
}
