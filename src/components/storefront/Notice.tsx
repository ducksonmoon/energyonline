"use client";

import { useEffect } from "react";
import { useShopUi } from "@/store/shop";

/** Confirmation at the bottom of the screen, in reach of the thumb, with the way to the cart. */
export function Notice() {
  const notice = useShopUi((s) => s.notice);
  const dismiss = useShopUi((s) => s.dismiss);
  const setCartOpen = useShopUi((s) => s.setCartOpen);
  const key = notice?.key;

  useEffect(() => {
    if (key === undefined) return;
    const id = setTimeout(dismiss, 5000);
    return () => clearTimeout(id);
  }, [key, dismiss]);

  // The live region is always there; screen readers only announce what changes inside one.
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom)+var(--buy-bar,0px))] z-40 lg:inset-x-auto lg:bottom-8 lg:left-10 lg:w-[420px] lg:[--buy-bar:0px]"
    >
      {notice && (
        <div className="pointer-events-auto flex min-h-14 items-center justify-between gap-3 rounded-shop bg-ink py-1.5 pl-1.5 pr-4 text-sm leading-[1.6] text-white">
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="h-11 flex-none rounded-shop-inner bg-highlight px-3.5 font-bold text-ink"
          >
            دیدن سبد
          </button>
        </div>
      )}
    </div>
  );
}
