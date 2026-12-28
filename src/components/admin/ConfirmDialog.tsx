"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { primaryButton, secondaryButton } from "@/components/admin/ui";

/** Asks before something that cannot be taken back. It is open for as long as it is rendered. */
export function ConfirmDialog({
  title,
  children,
  confirm,
  pending = false,
  disabled = false,
  onConfirm,
  onClose,
}: {
  title: string;
  children: ReactNode;
  confirm: string;
  pending?: boolean;
  /** While something in the dialog still has to be filled in. */
  disabled?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && !pending && onClose()}
      className="m-auto w-[min(400px,calc(100vw-32px))] rounded-shop bg-white p-0 text-ink backdrop:bg-ink/45"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onConfirm();
        }}
        className="flex flex-col gap-2.5 p-6"
      >
        <h2 className="text-lg font-extrabold leading-[1.6]">{title}</h2>
        <div className="leading-[1.8] text-ink-mid">{children}</div>
        <div className="flex gap-2 pt-2.5">
          <button type="submit" disabled={pending || disabled} className={`${primaryButton} flex-1`}>
            {pending ? "یک لحظه…" : confirm}
          </button>
          <button type="button" onClick={onClose} disabled={pending} className={`${secondaryButton} flex-1`}>
            انصراف
          </button>
        </div>
      </form>
    </dialog>
  );
}
