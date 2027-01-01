import { useState } from "react";
import { X } from "lucide-react";
import { fieldClass, iconButton, smallButton } from "@/components/admin/ui";
import { ColorDot } from "@/components/storefront/ColorDot";
import { COLORS } from "@/lib/colors";

type Color = { name: string; hex: string | null };

/** The usual colors by name, and a field for any other color or a pattern. */
export function ColorPicker({
  value,
  taken,
  onPick,
}: {
  value: Color;
  /** Names the product's other colors have. */
  taken: string[];
  onPick: (color: Color) => void;
}) {
  const own = value.name !== "" && !COLORS.some((c) => c.name === value.name);
  const [name, setName] = useState(own ? value.name : "");
  const [hex, setHex] = useState(own ? value.hex : null);
  const typed = name.trim().replace(/\s+/g, " ");
  const isTaken = taken.includes(typed);

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="رنگ‌های آماده" className="flex flex-wrap gap-2">
        {COLORS.map((c) => (
          <button
            key={c.name}
            type="button"
            aria-pressed={c.name === value.name}
            disabled={taken.includes(c.name)}
            onClick={() => onPick(c)}
            className={`flex h-11 items-center gap-2 whitespace-nowrap rounded-shop border px-3 disabled:opacity-40 ${
              c.name === value.name ? "border-ink bg-highlight font-bold" : "border-edge bg-white"
            }`}
          >
            <ColorDot hex={c.hex} size={18} />
            {c.name}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (typed && !isTaken) onPick({ name: typed, hex });
        }}
        className="flex flex-col gap-1.5"
      >
        <span className="text-sm font-semibold">رنگ یا طرح دیگه</span>
        <div className="flex flex-wrap gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={30}
            aria-label="اسم رنگ یا طرح"
            aria-invalid={isTaken || undefined}
            placeholder="مثلا چهارخونه سبز"
            className={`${fieldClass} h-11 max-w-[220px]`}
          />
          <div className="flex items-center">
            <label className={`relative flex cursor-pointer items-center gap-2 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 ${smallButton}`}>
              <ColorDot hex={hex} size={18} />
              {hex ? "رنگ دایره" : "انتخاب رنگ دایره"}
              <input
                type="color"
                value={hex ?? "#808080"}
                onChange={(e) => setHex(e.target.value)}
                className="absolute inset-0 size-full cursor-pointer opacity-0"
              />
            </label>
            {hex && (
              <button type="button" onClick={() => setHex(null)} aria-label="بدون رنگ دایره" className={iconButton}>
                <X aria-hidden="true" size={17} strokeWidth={1.8} />
              </button>
            )}
          </div>
          <button type="submit" disabled={!typed || isTaken} className={smallButton}>
            انتخاب
          </button>
        </div>
        <span className={`text-[13px] ${isTaken ? "text-sale" : "text-ink-soft"}`}>
          {isTaken ? "این محصول همین رنگ رو داره" : "برای پارچه طرح‌دار رنگ دایره لازم نیست. تکه‌ای از عکسش نشون داده می‌شه."}
        </span>
      </form>
    </div>
  );
}
