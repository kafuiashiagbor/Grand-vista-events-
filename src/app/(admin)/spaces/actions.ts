"use server";

import { revalidatePath } from "next/cache";
import { run } from "@/lib/actions";
import { requireAdmin } from "@/lib/auth";
import { FormError, friendlyDbError, num, required, text } from "@/lib/forms";
import type { ActionState } from "@/lib/types";

export async function updateSpaceAction(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { error } = await supabase
      .from("spaces")
      .update({
        name: required(form, "name", "Name"),
        base_price: num(form, "base_price"),
        capacity: num(form, "capacity"),
        is_active: form.get("is_active") === "on",
        notes: text(form, "notes"),
      })
      .eq("id", id);
    if (error) throw new FormError(friendlyDbError(error));
    revalidatePath("/", "layout");
    return { ok: "Saved." };
  });
}

export async function addSpaceAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const kind = text(form, "kind") ?? "room";
    if (!["hall", "outdoor", "room"].includes(kind)) throw new FormError("Unknown kind of space.");
    const { error } = await supabase.from("spaces").insert({
      name: required(form, "name", "Name"),
      kind,
      base_price: num(form, "base_price"),
      capacity: num(form, "capacity"),
    });
    if (error) throw new FormError(friendlyDbError(error));
    revalidatePath("/", "layout");
    return { ok: "Space added." };
  });
}
