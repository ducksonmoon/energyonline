import { cell, Figures, headCell, PageHead, SectionTitle, Thumb } from "@/components/admin/ui";
import { WeekChart } from "@/components/admin/WeekChart";
import { requireAdmin } from "@/lib/auth";
import { formatNumber, formatToman, toFa } from "@/lib/format";
import { formatDay, formatNearDay, formatWeekday, formatWhen, startOfMonth } from "@/lib/jalali";
import { getSalesReport } from "@/lib/queries";
import { formatSize } from "@/lib/sizes";

/** "قرمز، M". The word "سایز" is in the column's title. */
const piece = (s: { color: { name: string } | null; colorName: string | null; size: string }) =>
  [s.color?.name ?? s.colorName, formatSize(s.size)].filter(Boolean).join("، ");

export default async function AdminReportsPage() {
  await requireAdmin();
  const report = await getSalesReport();

  return (
    <>
      <PageHead title="گزارش فروش" />

      <Figures
        items={[
          { label: "امروز", value: report.today.count, note: formatToman(report.today.revenue) },
          { label: "۷ روز اخیر", value: report.week.count, note: formatToman(report.week.revenue) },
          { label: `از ${formatDay(startOfMonth())}`, value: report.month.count, note: formatToman(report.month.revenue) },
        ]}
      />

      {report.recent.length === 0 ? (
        <p className="text-ink-mid">هنوز فروشی ثبت نشده. فروش‌هایی که توی «ثبت فروش» می‌زنی اینجا جمع می‌شن.</p>
      ) : (
        <>
          <WeekChart
            days={report.days.map(({ day, count, revenue }) => ({
              name: formatWeekday(day),
              label: formatNearDay(day),
              count,
              revenue,
            }))}
          />

          <div className="grid items-start gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <section aria-labelledby="top">
              <SectionTitle id="top" note="از ابتدا تا امروز">
                پرفروش‌ترین‌ها
              </SectionTitle>
              <ol className="pt-2">
                {report.topProducts.map((p) => (
                  <li key={p.id} className="flex items-center gap-3.5 border-t border-line py-2.5">
                    <Thumb src={p.image} iconKey={p.iconKey} />
                    <div className="min-w-0 flex-1 leading-[1.6]">
                      <div className="font-semibold">{p.name}</div>
                      <div className="text-[13px] text-ink-soft">{formatToman(p.revenue)}</div>
                      {p.colors.length > 0 && (
                        <div className="text-[13px] text-ink-mid">
                          {p.colors.map((c) => `${c.name} ${toFa(c.count)}`).join("، ")}
                        </div>
                      )}
                    </div>
                    <span className="flex-none font-bold">{toFa(p.count)} فروش</span>
                  </li>
                ))}
              </ol>
            </section>

            <section aria-labelledby="staff">
              <SectionTitle id="staff" note="از ابتدا تا امروز">
                کارکنان
              </SectionTitle>
              <ul className="pt-2">
                {report.staff.map((s) => (
                  <li key={s.username} className="flex min-h-[60px] items-center justify-between gap-3.5 border-t border-line">
                    <span dir="ltr" className="font-semibold">
                      {s.username}
                    </span>
                    <span className="text-left leading-[1.6]">
                      <span className="block font-bold">{toFa(s.count)} فروش</span>
                      <span className="text-[13px] text-ink-soft">{formatToman(s.revenue)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section aria-labelledby="recent">
            <SectionTitle id="recent">آخرین فروش‌ها</SectionTitle>
            <table className="mt-2 hidden w-full table-fixed border-separate border-spacing-0 lg:table">
              <thead>
                <tr>
                  <th scope="col" className={`w-[32%] ${headCell}`}>
                    محصول
                  </th>
                  <th scope="col" className={`w-[16%] ${headCell}`}>
                    رنگ و سایز
                  </th>
                  <th scope="col" className={`w-[20%] ${headCell}`}>
                    قیمت (تومان)
                  </th>
                  <th scope="col" className={`w-[14%] ${headCell}`}>
                    کارمند
                  </th>
                  <th scope="col" className={`w-[18%] ${headCell}`}>
                    زمان
                  </th>
                </tr>
              </thead>
              <tbody>
                {report.recent.map((s) => (
                  <tr key={s.id}>
                    <th scope="row" className={`${cell} font-semibold`}>
                      {s.product.name}
                    </th>
                    <td className={cell}>{piece(s)}</td>
                    <td className={cell}>{formatNumber(s.price)}</td>
                    <td className={cell}>
                      <span dir="ltr">{s.soldBy}</span>
                    </td>
                    <td className={`${cell} text-ink-mid`}>{formatWhen(s.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="pt-2 lg:hidden">
              {report.recent.map((s) => (
                <li key={s.id} className="border-t border-line py-2.5 leading-[1.6]">
                  <div className="flex justify-between gap-3">
                    <span className="min-w-0 font-semibold">{s.product.name}</span>
                    <span className="flex-none">{formatNumber(s.price)}</span>
                  </div>
                  <div className="flex justify-between gap-3 text-[13px] text-ink-soft">
                    <span>
                      {piece(s)}، <span dir="ltr">{s.soldBy}</span>
                    </span>
                    <span>{formatWhen(s.createdAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </>
  );
}
