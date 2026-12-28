import Image from "next/image";
import { ChevronDown } from "lucide-react";
import type { StoreSettings } from "@/generated/prisma";
import { toFa } from "@/lib/format";
import { instagramUrl, telegramUrl } from "@/lib/order";

const link = "flex min-h-11 items-center underline-offset-4 hover:underline";

export function SiteFooter({ settings, tagline }: { settings: StoreSettings; tagline: string }) {
  const hours = [
    ["شنبه تا چهارشنبه", settings.hoursWeekday],
    ["پنج‌شنبه", settings.hoursThursday],
    ["جمعه", settings.hoursFriday],
  ];

  return (
    <footer className="bg-tile text-sm leading-[1.8]">
      <div className="shop-wrap grid gap-x-12 gap-y-6 py-8 sm:grid-cols-2 lg:grid-cols-4 lg:py-12">
        <div className="flex flex-col items-start gap-3.5">
          <Image
            src="/brand/energie-logo-dark.png"
            alt="انرژی"
            width={1984}
            height={321}
            sizes="150px"
            className="h-[22px] w-auto"
          />
          {tagline && <p>{tagline}</p>}
        </div>

        <div>
          <h2 className="font-bold">فروشگاه</h2>
          <p className="mt-1">{settings.address}</p>
          <a href={settings.mapUrl} target="_blank" rel="noreferrer" className={link}>
            مسیریابی در گوگل‌مپ
          </a>
          {/* The map itself is a page of Google's; it loads only for someone who opens it. */}
          <details className="fold">
            <summary className="flex min-h-11 w-fit items-center gap-2">
              نمایش نقشه
              <ChevronDown aria-hidden="true" size={16} strokeWidth={1.6} />
            </summary>
            <iframe
              src={`https://www.google.com/maps?q=${settings.mapLat},${settings.mapLng}&z=16&output=embed`}
              className="mb-2 aspect-video w-full rounded-shop border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="نقشه فروشگاه"
            />
          </details>
        </div>

        <div>
          <h2 className="font-bold">ساعات کاری</h2>
          <dl className="mt-1 grid max-w-[260px] grid-cols-[auto_1fr] gap-x-6">
            {hours.map(([day, time]) => (
              <div key={day} className="contents">
                <dt>{day}</dt>
                <dd>{time}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div>
          <h2 className="font-bold">ارتباط با ما</h2>
          <PhoneLink label="فروشگاه" phone={settings.phone} />
          <PhoneLink label="سفارش از ترکیه" phone={settings.phoneTurkey} />
          <a href={instagramUrl(settings.instagramHandle)} target="_blank" rel="noreferrer" className={link}>
            اینستاگرام
          </a>
          <a href={telegramUrl(settings.telegramHandle)} target="_blank" rel="noreferrer" className={link}>
            تلگرام
          </a>
        </div>
      </div>
      <p className="shop-wrap pb-8 text-xs text-ink-soft">© انرژی. تمامی حقوق محفوظ است.</p>
    </footer>
  );
}

function PhoneLink({ label, phone }: { label: string; phone: string }) {
  return (
    <a href={`tel:${phone.replace(/[^0-9+]/g, "")}`} className={`${link} gap-2`}>
      {label}
      <span dir="ltr">{toFa(phone)}</span>
    </a>
  );
}
