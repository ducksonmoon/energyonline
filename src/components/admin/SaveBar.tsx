"use client";

import { useEffect } from "react";
import { primaryButton, secondaryButton } from "@/components/admin/ui";

/** Stays at the bottom of a form from the first change until it is saved or taken back. */
export function SaveBar({
  dirty,
  pending,
  error,
  label = "ذخیره تغییرات",
  onSave,
  onCancel,
  idle,
}: {
  dirty: boolean;
  pending: boolean;
  /** What has to be put right before it can be saved. */
  error?: string | null;
  label?: string;
  onSave: () => void;
  onCancel: () => void;
  /** On a page that is one single form the bar is always there, and says this while nothing has changed. */
  idle?: string;
}) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (!dirty && idle == null) return null;
  return (
    <div
      data-save-bar
      className="sticky bottom-0 z-10 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-ink bg-white pb-[calc(12px+env(safe-area-inset-bottom))] pt-3"
    >
      <span role="status" className={`flex-[1_1_180px] text-sm ${error ? "text-sale" : "text-ink-mid"} ${dirty ? "" : "max-lg:hidden"}`}>
        {error || (dirty ? "تغییرات هنوز ذخیره نشده" : idle)}
      </span>
      <div className="flex flex-auto gap-2 lg:flex-none">
        <button type="button" onClick={onCancel} disabled={pending} className={secondaryButton}>
          انصراف
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={!dirty || pending || !!error}
          className={`${primaryButton} flex-1 lg:min-w-[180px]`}
        >
          {pending ? "در حال ذخیره…" : label}
        </button>
      </div>
    </div>
  );
}
