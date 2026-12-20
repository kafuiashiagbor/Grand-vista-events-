"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { run } from "@/lib/actions";
import { requireAdmin } from "@/lib/auth";
import { FormError, friendlyDbError, required, text } from "@/lib/forms";
import type { ActionState } from "@/lib/types";

function readVendor(form: FormData) {
  return {
    name: required(form, "name", "Name"),
    service: required(form, "service", "Service"),
    contact_person: text(form, "contact_person"),
    phone: text(form, "phone"),
    email: text(form, "email"),
    notes: text(form, "notes"),
  };
}

export async function createVendorAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { data, error } = await supabase.from("vendors").insert(readVendor(form)).select("id").single();
    if (error) throw new FormError(friendlyDbError(error));
    revalidatePath("/vendors");
    redirect(`/vendors/${data.id}`);
  });
}

export async function updateVendorAction(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { error } = await supabase.from("vendors").update(readVendor(form)).eq("id", id);
    if (error) throw new FormError(friendlyDbError(error));
    revalidatePath("/", "layout");
    return { ok: "Saved." };
  });
}

export async function deleteVendorAction(id: string): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { error } = await supabase.from("vendors").delete().eq("id", id);
    if (error) throw new FormError(friendlyDbError(error));
    revalidatePath("/vendors");
    redirect("/vendors");
  });
}
