import { toFa } from "@/lib/format";
import { instagramUrl } from "@/lib/order";

/** How ordering works. While orders are paused it says so here too, not only in the cart. */
export function OrderSteps({
  steps,
  salesPaused,
  salesPausedMessage,
  instagramHandle,
}: {
  steps: string[];
  salesPaused: boolean;
  salesPausedMessage: string;
  instagramHandle: string;
}) {
  return (
    <section className="flex flex-col gap-4 lg:gap-5">
      <h2 className="text-xl font-extrabold leading-normal lg:text-[26px]">
        {salesPaused ? "سفارش و خرید" : "سفارش از دایرکت"}
      </h2>
      {salesPaused ? (
        <p className="max-w-[52ch] whitespace-pre-line text-[15px] leading-[1.9]">{salesPausedMessage}</p>
      ) : (
        <ol className="flex flex-col gap-2.5 lg:gap-3">
          {steps.map((step, i) => (
            <li key={step} className="flex gap-3.5 text-[15px] leading-[1.8]">
              <span aria-hidden="true" className="min-w-4 text-xl font-extrabold leading-[1.35]">
                {toFa(i + 1)}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      )}
      <p className="max-w-[46ch] text-sm leading-[1.9] text-ink-mid lg:text-[15px]">
        چیزی می‌خواهید که اینجا نیست؟{" "}
        <a
          href={instagramUrl(instagramHandle)}
          target="_blank"
          rel="noreferrer"
          className="text-ink underline underline-offset-4"
        >
          در دایرکت اینستاگرام
        </a>{" "}
        بگویید تا از ترکیه برایتان تهیه کنیم.
      </p>
    </section>
  );
}
