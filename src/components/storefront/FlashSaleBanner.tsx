"use client";

import { clockText, useCountdown } from "@/lib/useCountdown";

export function FlashSaleBanner({ endsAt, bannerText }: { endsAt: Date | null; bannerText: string }) {
  const { text, expired } = useCountdown(endsAt, clockText);
  if (expired) return null;

  return (
    <a
      href="#flash"
      className="flex min-h-11 flex-wrap items-center justify-center gap-x-3 bg-sale px-4 py-2 text-center text-sm font-semibold text-white"
    >
      <span>{bannerText}</span>
      <span className="min-w-[8ch] font-extrabold tabular-nums" dir="ltr">
        {text}
      </span>
    </a>
  );
}
