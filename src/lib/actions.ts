import "server-only";
import { FormError } from "@/lib/forms";
import type { ActionState } from "@/lib/types";

/**
 * Wraps a server action body so that FormError messages come back to the
 * form instead of crashing the page. redirect() still works because Next
 * implements it as a thrown error, which we re-throw.
 */
export async function run(fn: () => Promise<ActionState | void>): Promise<ActionState> {
  try {
    return (await fn()) ?? undefined;
  } catch (e) {
    if (e instanceof FormError) return { error: e.message };
    throw e;
  }
}
