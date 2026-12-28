import type { MouseEvent } from "react";

/** Lets a link act without leaving the page. Clicks that open a new tab or window stay with the browser. */
export function inPlace(e: MouseEvent, action: (() => void) | undefined) {
  if (!action || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  action();
}
