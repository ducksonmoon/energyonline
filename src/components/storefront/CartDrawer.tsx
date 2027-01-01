"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { Minus, Plus, X } from "lucide-react";
import { getLiveProducts } from "@/app/actions";
import { ProductPhoto } from "@/components/storefront/ProductPhoto";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cartTotal, liveStock, type CartItem, type LiveProducts } from "@/lib/cart";
import { pieceLabel } from "@/lib/colors";
import { formatToman, toFa } from "@/lib/format";
import { instagramChatUrl, instagramUrl, orderText } from "@/lib/order";
import { useCartStore } from "@/store/cart";
import { useShopUi } from "@/store/shop";

type Checkout = { salesPaused: boolean; salesPausedMessage: string; instagramHandle: string };

export function CartDrawer({ accentColor, ...checkout }: Checkout & { accentColor: string }) {
  const open = useShopUi((s) => s.cartOpen);
  const setOpen = useShopUi((s) => s.setCartOpen);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {/* On the left, where the cart button is in this right-to-left layout. */}
      <SheetContent
        side="left"
        dir="rtl"
        showCloseButton={false}
        overlayClassName="supports-backdrop-filter:backdrop-blur-none"
        className="energy-root gap-0 border-0 shadow-none data-[side=left]:w-full data-[side=left]:border-0 data-[side=left]:sm:max-w-[440px]"
        style={{ "--accent": accentColor } as CSSProperties}
      >
        <div className="flex h-[60px] flex-none items-center justify-between border-b border-line pl-1.5 pr-4 lg:h-[72px] lg:pl-3 lg:pr-6">
          <SheetTitle className="font-sans text-xl font-extrabold text-ink">سبد خرید</SheetTitle>
          <SheetClose aria-label="بستن سبد" className="flex size-11 items-center justify-center">
            <X aria-hidden="true" size={22} strokeWidth={1.7} />
          </SheetClose>
        </div>
        <CartContents {...checkout} onClose={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

/** Mounted each time the cart opens, so stock and prices are checked again each time. */
function CartContents({ onClose, ...checkout }: Checkout & { onClose: () => void }) {
  const items = useCartStore((s) => s.items);
  const refresh = useCartStore((s) => s.refresh);
  const [live, setLive] = useState<LiveProducts | null>(null);

  useEffect(() => {
    let closed = false;
    getLiveProducts([...new Set(useCartStore.getState().items.map((i) => i.productId))])
      .then((products) => {
        if (closed) return;
        refresh(products);
        setLive(products);
      })
      // Offline: the cart stays usable, only without raising quantities. The shop confirms stock in any case.
      .catch(() => {});
    return () => {
      closed = true;
    };
  }, [refresh]);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 px-4 py-8 text-[15px] leading-[1.8] lg:px-6">
        <p>هنوز چیزی انتخاب نکرده‌اید.</p>
        <button type="button" onClick={onClose} className="h-12 rounded-shop bg-ink px-5 font-bold text-white">
          دیدن محصولات
        </button>
      </div>
    );
  }

  const available = items.filter((i) => !live || liveStock(i, live) > 0);
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 lg:px-6">
        <ul>
          {items.map((item) => (
            <CartLine key={item.id} item={item} stock={live && liveStock(item, live)} />
          ))}
        </ul>
        {available.length > 0 && !checkout.salesPaused && (
          <div className="flex flex-col gap-2 pt-5">
            <h3 className="text-sm font-bold">متن سفارش شما</h3>
            <p className="select-text whitespace-pre-line rounded-shop bg-tile px-4 py-3.5 text-sm leading-[1.9]">
              {orderText(available)}
            </p>
          </div>
        )}
      </div>
      {available.length > 0 && (
        <div className="flex flex-none flex-col gap-3 border-t border-line p-4 pb-[calc(16px+env(safe-area-inset-bottom))] lg:px-6 lg:pt-5">
          <p className="flex items-baseline justify-between">
            <span className="text-sm">جمع سبد</span>
            <span className="text-xl font-extrabold">{formatToman(cartTotal(available))}</span>
          </p>
          {checkout.salesPaused ? <PausedCheckout {...checkout} /> : <SendOrder {...checkout} text={orderText(available)} />}
        </div>
      )}
    </>
  );
}

/** `stock` is null until it has been checked. */
function CartLine({ item, stock }: { item: CartItem; stock: number | null }) {
  const removeItem = useCartStore((s) => s.removeItem);
  const setQty = useCartStore((s) => s.setQty);
  const gone = stock === 0;
  const atMax = stock === null || item.qty >= stock;

  return (
    <li className="flex gap-3.5 border-b border-line py-4">
      <span className={`relative h-28 w-[84px] flex-none overflow-hidden rounded-shop ${gone ? "opacity-50" : ""}`}>
        <ProductPhoto src={item.image} alt="" iconKey="tag" iconSize={24} sizes="84px" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div className="flex justify-between gap-2">
          <div className="text-sm leading-[1.6]">
            <p className="font-semibold">{item.name}</p>
            <p className="text-ink-soft">{pieceLabel(item.colorName, item.size)}</p>
          </div>
          <button
            type="button"
            onClick={() => removeItem(item.id)}
            aria-label={`حذف ${item.name}، ${pieceLabel(item.colorName, item.size)} از سبد`}
            className="-ml-3 -mt-2.5 flex size-11 flex-none items-center justify-center text-ink-soft"
          >
            <X aria-hidden="true" size={18} strokeWidth={1.7} />
          </button>
        </div>
        {gone ? (
          <p className="text-sm font-semibold text-sale">تمام شد و در سفارش نمی‌آید.</p>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center rounded-shop border border-edge">
              <button
                type="button"
                disabled={atMax}
                onClick={() => setQty(item.id, item.qty + 1, stock ?? item.qty)}
                aria-label="یکی بیشتر"
                className="flex h-[42px] w-11 items-center justify-center disabled:text-ink-soft disabled:opacity-50"
              >
                <Plus aria-hidden="true" size={16} strokeWidth={1.8} />
              </button>
              <span className="min-w-5 text-center text-[15px] font-bold">{toFa(item.qty)}</span>
              <button
                type="button"
                onClick={() => setQty(item.id, item.qty - 1, item.qty)}
                aria-label={item.qty === 1 ? "حذف از سبد" : "یکی کمتر"}
                className="flex h-[42px] w-11 items-center justify-center"
              >
                <Minus aria-hidden="true" size={16} strokeWidth={1.8} />
              </button>
            </div>
            <p className="flex flex-col items-end text-sm leading-normal">
              <span className="font-bold">{formatToman(item.price * item.qty)}</span>
              {stock !== null && atMax && <span className="text-xs text-sale">آخرین موجودی</span>}
            </p>
          </div>
        )}
      </div>
    </li>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Instagram accepts no text through a link, so sending takes two steps: copy, then open the chat and paste. */
function SendOrder({ text, instagramHandle }: { text: string; instagramHandle: string }) {
  const [copied, setCopied] = useState<{ text: string; ok: boolean } | null>(null);
  // Changing the cart after copying makes the copied text wrong, so the button returns.
  const current = copied?.text === text ? copied : null;

  return (
    <>
      {current ? (
        <a
          href={instagramChatUrl(instagramHandle)}
          target="_blank"
          rel="noreferrer"
          className="flex h-[54px] items-center justify-center rounded-shop bg-highlight text-base font-bold"
        >
          {current.ok ? "کپی شد. باز کردن دایرکت" : "باز کردن دایرکت"}
        </a>
      ) : (
        <button
          type="button"
          onClick={async () => setCopied({ text, ok: await copyText(text) })}
          className="h-[54px] rounded-shop bg-ink text-base font-bold text-white"
        >
          کپی متن سفارش
        </button>
      )}
      <p role="status" className="text-[13px] leading-[1.7] text-ink-soft">
        {current && !current.ok
          ? "مرورگر اجازه کپی نداد. متن سفارش را از کادر بالا انتخاب و کپی کنید."
          : current
            ? "متن سفارش را در دایرکت بچسبانید و بفرستید."
            : "پرداختی در سایت انجام نمی‌شود. فروشگاه موجودی را در دایرکت تأیید می‌کند."}
      </p>
    </>
  );
}

function PausedCheckout({ salesPausedMessage, instagramHandle }: Checkout) {
  return (
    <>
      <p className="whitespace-pre-line rounded-shop bg-tile px-4 py-3.5 text-sm leading-[1.9]">{salesPausedMessage}</p>
      {instagramHandle && (
        <a
          href={instagramUrl(instagramHandle)}
          target="_blank"
          rel="noreferrer"
          className="flex h-[54px] items-center justify-center gap-2 rounded-shop bg-ink text-base font-bold text-white"
        >
          پیام در اینستاگرام
        </a>
      )}
    </>
  );
}
