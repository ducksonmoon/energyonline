"use client";

import { formatSize } from "@/lib/sizes";

export function SizeFilter({
  options,
  selected,
  onToggle,
  onClear,
}: {
  options: string[];
  selected: string[];
  onToggle: (size: string) => void;
  onClear: () => void;
}) {
  return (
    <div role="group" aria-label="سایز من" className="flex min-w-0 items-center">
      <span className="flex-none pl-3 text-sm font-bold lg:text-[15px]">سایز من</span>
      {/* The padding keeps focus outlines from being cut off by the scroll area. */}
      <div className="no-scrollbar -my-1 flex min-w-0 gap-1.5 overflow-x-auto py-1 pl-4 pr-1 lg:flex-wrap lg:gap-2">
        {options.map((size) => {
          const on = selected.includes(size);
          return (
            <button
              key={size}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(size)}
              className={`h-11 min-w-11 flex-none whitespace-nowrap rounded-shop border px-2 text-sm lg:text-[15px] ${
                on ? "border-ink bg-highlight font-extrabold" : "border-edge bg-white font-medium"
              }`}
            >
              {formatSize(size)}
            </button>
          );
        })}
        {selected.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="h-11 flex-none whitespace-nowrap px-2 text-sm underline underline-offset-4"
          >
            همه سایزها
          </button>
        )}
      </div>
    </div>
  );
}
