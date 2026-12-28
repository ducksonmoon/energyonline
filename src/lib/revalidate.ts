import { revalidatePath } from "next/cache";

/**
 * Refreshes every cached page. Any page of the shop shows the categories, the
 * cart's checkout step and other products, and takes its title from the
 * settings, so a change concerns them all, not just the one that was edited.
 */
export function revalidateStorefront() {
  revalidatePath("/", "layout");
}
