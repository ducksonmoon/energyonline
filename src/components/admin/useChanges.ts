import { useState } from "react";

/** A form's fields over what is saved: only what was changed is kept here, so the rest always shows the latest. */
export function useChanges<T extends object>(saved: T) {
  const [changes, setChanges] = useState<Partial<T>>({});
  const changed = (Object.keys(changes) as (keyof T)[]).some(
    (key) => JSON.stringify(changes[key]) !== JSON.stringify(saved[key])
  );
  return {
    draft: { ...saved, ...changes } as T,
    dirty: changed,
    change: (next: Partial<T>) => setChanges((current) => ({ ...current, ...next })),
    reset: () => setChanges({}),
  };
}
