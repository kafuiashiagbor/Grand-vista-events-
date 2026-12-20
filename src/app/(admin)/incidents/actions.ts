"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { run } from "@/lib/actions";
import { requireAdmin } from "@/lib/auth";
import { FormError, friendlyDbError, num, required, text } from "@/lib/forms";
import { localInputToIso } from "@/lib/format";
import type { ActionState } from "@/lib/types";

const TYPES = ["damage", "injury", "complaint"];

function readIncident(form: FormData) {
  const type = required(form, "type", "Type");
  if (!TYPES.includes(type)) throw new FormError("Unknown incident type.");
  const occurred = text(form, "occurred_at");
  return {
    type,
    title: required(form, "title", "Short summary"),
    description: text(form, "description"),
    occurred_at: occurred ? localInputToIso(occurred) : new Date().toISOString(),
    booking_id: text(form, "booking_id"),
    space_id: text(form, "space_id"),
    inventory_item_id: text(form, "inventory_item_id"),
    quantity_affected: num(form, "quantity_affected"),
    estimated_cost: num(form, "estimated_cost"),
    reported_by: text(form, "reported_by"),
  };
}

export async function createIncidentAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { data, error } = await supabase.from("incidents").insert(readIncident(form)).select("id").single();
    if (error) throw new FormError(friendlyDbError(error));
    revalidatePath("/", "layout");
    redirect(`/incidents/${data.id}`);
  });
}

export async function updateIncidentAction(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { error } = await supabase.from("incidents").update(readIncident(form)).eq("id", id);
    if (error) throw new FormError(friendlyDbError(error));
    revalidatePath("/", "layout");
    return { ok: "Saved." };
  });
}

export async function resolveIncidentAction(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { error } = await supabase
      .from("incidents")
      .update({ status: "resolved", resolution: required(form, "resolution", "What was done"), resolved_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw new FormError(friendlyDbError(error));
    revalidatePath("/", "layout");
    return { ok: "Marked resolved." };
  });
}

export async function reopenIncidentAction(id: string): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { error } = await supabase.from("incidents").update({ status: "open", resolved_at: null }).eq("id", id);
    if (error) throw new FormError(friendlyDbError(error));
    revalidatePath("/", "layout");
    return { ok: "Reopened." };
  });
}
