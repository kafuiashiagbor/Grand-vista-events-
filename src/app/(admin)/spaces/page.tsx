import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { Card, Field, PageHeader, inputClass } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import type { Space } from "@/lib/types";
import { addSpaceAction, updateSpaceAction } from "./actions";

export const metadata: Metadata = { title: "Spaces" };

export default async function SpacesPage() {
  const { supabase } = await requireAdmin();
  const { data: spaces } = await supabase.from("spaces").select("*").order("kind").order("name").returns<Space[]>();

  return (
    <>
      <PageHeader title="Spaces and prices" subtitle="The listed price is used when a booking's total is left blank." />
      <div className="grid gap-6 md:grid-cols-2">
        {(spaces ?? []).map((s) => (
          <Card key={s.id} title={s.name}>
            <ActionForm action={updateSpaceAction.bind(null, s.id)} className="grid gap-3 sm:grid-cols-2">
              <Field label="Name" className="sm:col-span-2">
                <input name="name" required defaultValue={s.name} className={inputClass} />
              </Field>
              <Field label="Listed price (GHC)" hint="Blank = not priced yet">
                <input name="base_price" inputMode="decimal" defaultValue={s.base_price ?? ""} className={inputClass} />
              </Field>
              <Field label="Capacity (guests)">
                <input name="capacity" type="number" min={1} defaultValue={s.capacity ?? ""} className={inputClass} />
              </Field>
              <Field label="Notes" className="sm:col-span-2">
                <input name="notes" defaultValue={s.notes ?? ""} className={inputClass} />
              </Field>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input type="checkbox" name="is_active" defaultChecked={s.is_active} className="h-4 w-4 accent-amber-700" />
                Can be booked
              </label>
            </ActionForm>
          </Card>
        ))}
        <Card title="Add a space">
          <ActionForm action={addSpaceAction} submitLabel="Add space" className="grid gap-3 sm:grid-cols-2">
            <Field label="Name" className="sm:col-span-2">
              <input name="name" required className={inputClass} />
            </Field>
            <Field label="Kind">
              <select name="kind" className={inputClass}>
                <option value="hall">Hall</option>
                <option value="outdoor">Outdoor</option>
                <option value="room">Room</option>
              </select>
            </Field>
            <Field label="Listed price (GHC)">
              <input name="base_price" inputMode="decimal" className={inputClass} />
            </Field>
            <Field label="Capacity (guests)">
              <input name="capacity" type="number" min={1} className={inputClass} />
            </Field>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
