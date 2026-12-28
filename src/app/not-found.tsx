import Link from "next/link";

export default function NotFound() {
  return (
    <div
      className="energy-root min-h-screen flex flex-col items-center justify-center gap-4 px-5 text-center"
      dir="rtl"
    >
      <div className="text-sm text-ink-soft">۴۰۴</div>
      <div className="text-2xl font-extrabold">
        این صفحه پیدا نشد
      </div>
      <p className="text-sm text-ink-soft max-w-sm leading-7">
        نشانی اشتباه است یا این صفحه دیگر وجود ندارد.
      </p>
      <Link
        href="/"
        className="mt-2 inline-flex items-center justify-center h-12 rounded-shop bg-ink px-5 text-[15px] font-bold text-white"
      >
        بازگشت به فروشگاه
      </Link>
    </div>
  );
}
