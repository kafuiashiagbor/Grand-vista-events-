"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { run } from "@/lib/actions";
import { requireAdmin } from "@/lib/auth";
import { FormError, friendlyDbError, required, text } from "@/lib/forms";
import type { ActionState } from "@/lib/types";

function readClient(form: FormData) {
  return {
    full_name: required(form, "full_name", "Name"),
    phone: required(form, "phone", "Phone"),
    email: text(form, "email"),
    organisation: text(form, "organisation"),
    notes: text(form, "notes"),
  };
}

export async function createClientAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { data, error } = await supabase.from("clients").insert(readClient(form)).select("id").single();
    if (error) throw new FormError(friendlyDbError(error));
    revalidatePath("/clients");
    redirect(`/clients/${data.id}`);
  });
}

export async function updateClientAction(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { error } = await supabase.from("clients").update(readClient(form)).eq("id", id);
    if (error) throw new FormError(friendlyDbError(error));
    revalidatePath("/", "layout");
    return { ok: "Saved." };
  });
}

export async function deleteClientAction(id: string): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { error } = await supabase.from("clients").delete().eq("id", id);
    if (error) throw new FormError(friendlyDbError(error));
    revalidatePath("/clients");
    redirect("/clients");
  });
}
