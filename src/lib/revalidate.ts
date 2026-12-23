import { revalidatePath } from "next/cache";

/**
 * Revalidates public ISR-cached pages immediately after admin/hotel mutations.
 */
export function revalidatePublicPages() {
  try {
    revalidatePath("/", "layout");
  } catch {
    // Ignore outside Next.js request lifecycle
  }
}
