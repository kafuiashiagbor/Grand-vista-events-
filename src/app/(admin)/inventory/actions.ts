"use server";

import { revalidatePath } from "next/cache";
import { run } from "@/lib/actions";
import { requireAdmin } from "@/lib/auth";
import { FormError, friendlyDbError, num, required, text } from "@/lib/forms";
import type { ActionState } from "@/lib/types";

export async function addItemAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const quantity = num(form, "quantity") ?? 0;
    if (quantity < 0 || !Number.isInteger(quantity)) throw new FormError("Starting quantity must be a whole number.");
    const { data, error } = await supabase
      .from("inventory_items")
      .insert({ name: required(form, "name", "Name"), unit: text(form, "unit") ?? "pcs", notes: text(form, "notes") })
      .select("id")
      .single();
    if (error) throw new FormError(friendlyDbError(error));
    if (quantity > 0) {
      const { error: adjError } = await supabase
        .from("inventory_adjustments")
        .insert({ item_id: data.id, change: quantity, reason: "Starting stock" });
      if (adjError) throw new FormError(friendlyDbError(adjError));
    }
    revalidatePath("/inventory");
    return { ok: "Item added." };
  });
}

export async function adjustStockAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const itemId = required(form, "item_id", "Item");
    const amount = num(form, "amount");
    if (!amount || amount <= 0 || !Number.isInteger(amount)) throw new FormError("Enter a whole number above zero.");
    const direction = text(form, "direction") === "remove" ? -1 : 1;
    const reason = required(form, "reason", "Reason");
    const { error } = await supabase.from("inventory_adjustments").insert({ item_id: itemId, change: direction * amount, reason });
    if (error) {
      if (error.message.includes("total_quantity")) throw new FormError("You can't remove more than you own.");
      throw new FormError(friendlyDbError(error));
    }
    revalidatePath("/inventory");
    return { ok: "Stock updated." };
  });
}
