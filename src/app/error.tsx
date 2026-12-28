"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div
      className="energy-root min-h-screen flex flex-col items-center justify-center gap-4 px-5 text-center"
      dir="rtl"
    >
      <div className="text-sm text-sale">خطا</div>
      <div className="text-2xl font-extrabold">
        مشکلی پیش آمد
      </div>
      <p className="text-sm text-ink-soft max-w-sm leading-7">
        صفحه باز نشد. دوباره امتحان کنید یا به صفحه اصلی برگردید.
      </p>
      <div className="flex items-center gap-3 mt-2">
        <button
          onClick={reset}
          className="inline-flex items-center justify-center h-12 rounded-shop bg-ink px-5 text-[15px] font-bold text-white"
        >
          تلاش دوباره
        </button>
        <Link
          href="/"
          className="inline-flex items-center justify-center h-12 rounded-shop border border-ink px-5 text-[15px] font-bold"
        >
          صفحه اصلی
        </Link>
      </div>
    </div>
  );
}
