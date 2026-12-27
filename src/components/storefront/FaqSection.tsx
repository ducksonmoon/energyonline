import { ChevronDown } from "lucide-react";

const FAQS = [
  {
    q: "آیا موجودی سایت واقعی است؟",
    a: "بله. هر محصولی که در سایت می‌بینید، در فروشگاه موجود است. به‌محض تمام شدن یک سایز، روی آن خط می‌خورد و دیگر قابل انتخاب نیست.",
  },
  {
    q: "چگونه از سایزبندی مطمئن شوم؟",
    a: "موجودی دقیق هر سایز کنار آن نوشته شده است. اگر تردید دارید، راهنمای سایز را در صفحه محصول ببینید.",
  },
  {
    q: "آیا تخفیف‌ها همیشگی هستند؟",
    a: "خیر. تخفیف‌ها فقط برای تعداد محدودی از محصولات و تا پایان موجودی همان‌هاست.",
  },
  {
    q: "شرایط بازگشت کالا چیست؟",
    a: "همه محصولات ضمانت اصالت دارند. اگر کالا مشکل داشته باشد، تا ۲۴ ساعت پس از دریافت می‌توانید آن را برگردانید. اتیکت و برچسب باید دست‌نخورده و متصل باشد.",
  },
];

export function FaqSection() {
  return (
    <section>
      <h2 className="mb-2 text-xl font-extrabold leading-normal lg:text-[26px]">پرسش‌های متداول</h2>
      {FAQS.map(({ q, a }) => (
        <details key={q} className="fold border-b border-line">
          <summary className="flex min-h-14 items-center justify-between gap-3 text-[15px] font-semibold">
            {q}
            <ChevronDown aria-hidden="true" size={18} strokeWidth={1.6} />
          </summary>
          <p className="max-w-[62ch] pb-[18px] text-sm leading-[1.9] text-ink-mid">{a}</p>
        </details>
      ))}
    </section>
  );
}
