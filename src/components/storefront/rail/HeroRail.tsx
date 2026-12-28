"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { HangingProduct, mountOf } from "@/components/storefront/rail/HangingProduct";
import { RailShow } from "@/components/storefront/rail/railShow";
import type { ProductVM } from "@/lib/productViewModel";
import { formatSize } from "@/lib/sizes";

const u = (units: number) => `calc(var(--u) * ${units})`;
const fromTop = (units: number) => `calc(var(--top) + var(--u) * ${units})`;
const dot = (left: number, top: number, size: number): CSSProperties => ({
  left: u(left),
  top: fromTop(top),
  width: u(size),
  height: u(size),
});

/** The opening plays once per visit, not on every return from a product. */
let opened = false;

/**
 * The hero: the shop's own name, with the line that joins its letters pulled
 * out into a clothes rail that carries what is in stock. The lettering is
 * Vazirmatn Black (SIL OFL), drawn as paths so that the rail can meet it exactly.
 *
 * `tallest` is measured over the whole catalogue, so choosing a size does not
 * change the height and move the size buttons away from under the finger.
 */
export function HeroRail({
  products,
  mySizes,
  catalogue,
  city,
}: {
  products: ProductVM[];
  mySizes: string[];
  catalogue: ProductVM[];
  city: string;
}) {
  const root = useRef<HTMLElement>(null);
  const show = useRef<RailShow | null>(null);
  const hung = products.map((p) => p.id).join();
  const lastHung = useRef(hung);

  useEffect(() => {
    const el = root.current!;
    const current = new RailShow(el);
    show.current = current;
    if (!opened) {
      const photos = [...el.querySelectorAll("img")].map((img) =>
        img.complete ? null : new Promise((done) => ["load", "error"].forEach((e) => img.addEventListener(e, done)))
      );
      // Clothes that are still loading would open an empty rail, but nobody waits long for a slow photo.
      void Promise.race([Promise.all(photos), new Promise((done) => setTimeout(done, 1500))]).then(() => {
        if (show.current !== current || opened) return;
        opened = true;
        current.open();
      });
    }
    return () => {
      show.current = null;
      current.destroy();
    };
  }, []);

  useEffect(() => {
    if (lastHung.current === hung) return;
    lastHung.current = hung;
    if (opened) show.current?.rehang();
  }, [hung]);

  const tallest = Math.max(160, ...catalogue.filter((p) => p.totalStock > 0).map((p) => mountOf(p).height));

  return (
    <section
      ref={root}
      aria-label="تازه‌های فروشگاه، روی رگال"
      className="rail"
      style={{ "--tallest": `${tallest}px`, "--count": products.length } as CSSProperties}
    >
      <div className="absolute inset-x-0 top-0 h-[var(--base)] bg-highlight" />
      <div data-rail="track" className="no-scrollbar relative overflow-x-auto overflow-y-hidden">
        <div className="rail-stage">
          <div data-rail="letters" className="relative z-[2] flex-none cursor-pointer" style={{ width: u(1037) }}>
            <Letters viewBox="565 -1420 1037 1980">
              <path d="M703 0H545V-310H705Q776 -310 803 -355Q830 -400 830 -470Q830 -538 813 -620Q796 -702 778 -780L1057 -852Q1077 -755 1088 -660Q1100 -565 1100 -478Q1100 -342 1064 -234Q1028 -126 942 -63Q855 0 703 0Z" />
              <path d="M1602 -1407V-1H1313V-1407Z" />
            </Letters>
            <i data-rail="ball" className="absolute rounded-full bg-sale" style={dot(85, 109, 340)} />
          </div>

          <div data-rail="span" className="rail-span">
            <div
              data-rail="head"
              className="absolute right-[18px] top-0 flex h-[calc(var(--base)-var(--t)-var(--u)*204)] items-center lg:right-8"
            >
              <h1 className="whitespace-nowrap text-[21px] font-extrabold leading-[1.4] lg:text-[30px] min-[1320px]:text-[40px]">
                اورجینال ترکیه،
                <br />
                همین حالا روی رگال
              </h1>
            </div>
            <div
              data-rail="bar"
              className="absolute -inset-x-0.5 top-[calc(var(--base)-var(--t))] h-[var(--t)] origin-right bg-ink"
            />
            <div className="absolute inset-x-0 top-[calc(var(--base)-var(--t))] flex">
              {products.map((p) => (
                <HangingProduct key={p.id} product={p} />
              ))}
            </div>
            {products.length === 0 && (
              <p className="absolute inset-x-0 top-[var(--base)] mt-12 text-center text-base">
                {mySizes.length > 0 ? "در این سایز چیزی روی رگال نیست." : "رگال به‌زودی پر می‌شود."}
              </p>
            )}
          </div>

          <div data-rail="tail" className="relative z-[2] flex-none" style={{ width: u(2957) }}>
            <div data-rail="letters" className="cursor-pointer">
              <Letters viewBox="82 -1420 2957 1980">
                <path d="M718 504Q503 504 362 421Q220 338 151 194Q82 51 82 -132Q82 -254 109 -384Q136 -515 187 -645L446 -546Q408 -438 382 -336Q356 -234 356 -147Q356 -53 389 26Q422 104 501 151Q580 198 718 198Q872 198 970 164Q1069 129 1116 84Q1163 39 1163 8Q1163 -10 1137 -10H975Q928 -10 872 -18Q816 -27 765 -60Q714 -92 682 -161Q649 -230 649 -350Q649 -455 684 -553Q718 -651 782 -730Q847 -808 938 -854Q1029 -900 1141 -900Q1305 -900 1432 -807L1334 -532Q1279 -562 1230 -574Q1181 -586 1143 -586Q1039 -586 980 -519Q921 -452 921 -351Q921 -329 938 -324Q955 -320 975 -320H1117Q1236 -320 1304 -284Q1372 -247 1400 -183Q1429 -119 1429 -37Q1429 112 1346 235Q1263 358 1104 431Q946 504 718 504Z" />
                <path d="M1543 547 1433 259Q1574 228 1680 181Q1787 134 1846 50Q1905 -33 1905 -172Q1905 -264 1874 -382Q1844 -499 1811 -597L2100 -691Q2140 -579 2161 -448Q2182 -318 2182 -198Q2182 20 2101 172Q2020 325 1876 417Q1732 509 1543 547Z" />
                <path d="M3041 0H3031Q2992 0 2954 -8Q2916 -15 2888 -30Q2845 206 2682 352Q2519 498 2262 547L2155 259Q2296 228 2402 181Q2509 134 2568 50Q2627 -33 2627 -172Q2627 -264 2596 -382Q2566 -499 2533 -597L2821 -691L2880 -461Q2896 -400 2926 -355Q2956 -310 3020 -310H3041Z" />
              </Letters>
              <div data-rail="dots" className="absolute inset-0">
                <i className="absolute rounded-full bg-sale" style={dot(1687, 50, 290)} />
                <i className="absolute rounded-full bg-sale" style={dot(1863, 360, 290)} />
                <i className="absolute rounded-full bg-sale" style={dot(1512, 360, 290)} />
              </div>
            </div>
            <p className="absolute left-0 right-6 top-[calc(var(--base)+var(--u)*560+22px)] text-sm leading-[1.9] text-ink-mid lg:top-[calc(var(--base)+var(--u)*560+40px)] lg:text-base min-[1320px]:right-[72px]">
              {mySizes.length > 0
                ? `رگال سایز شما: ${mySizes.map(formatSize).join("، ")}`
                : products.length > 0 && `هر چه روی رگال می‌بینید، همین الان در فروشگاه ${city} موجود است.`}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Letters({ viewBox, children }: { viewBox: string; children: React.ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={viewBox}
      preserveAspectRatio="none"
      className="absolute left-0 top-[var(--top)] w-full overflow-visible fill-ink"
      style={{ height: u(1980) }}
    >
      {children}
    </svg>
  );
}
