import { useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { toast } from "sonner";

/** Runs one of the panel's actions and says how it went. `after` runs only when it worked. */
export function useSave() {
  const [pending, startTransition] = useTransition();

  function save(action: () => Promise<{ error: string } | undefined>, done: string | null, after?: () => void) {
    startTransition(async () => {
      try {
        const result = await action();
        if (result) {
          toast.error(result.error);
          return;
        }
        if (done) toast(done);
        // Together with the refreshed page that the action sends back.
        if (after) startTransition(after);
      } catch (err) {
        // A session that has ended answers with a redirect to the sign-in page.
        unstable_rethrow(err);
        toast.error("انجام نشد. اینترنت رو چک کن و دوباره بزن");
      }
    });
  }

  return [pending, save] as const;
}
