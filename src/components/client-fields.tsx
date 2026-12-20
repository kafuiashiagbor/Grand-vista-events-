import { Field, inputClass } from "@/components/ui";
import type { Client } from "@/lib/types";

export function ClientFields({ client }: { client?: Partial<Client> }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Full name">
        <input name="full_name" required defaultValue={client?.full_name ?? ""} className={inputClass} />
      </Field>
      <Field label="Phone">
        <input name="phone" type="tel" required defaultValue={client?.phone ?? ""} className={inputClass} />
      </Field>
      <Field label="Email (optional)">
        <input name="email" type="email" defaultValue={client?.email ?? ""} className={inputClass} />
      </Field>
      <Field label="Organisation (optional)">
        <input name="organisation" defaultValue={client?.organisation ?? ""} className={inputClass} />
      </Field>
      <Field label="Notes" className="sm:col-span-2" hint="Where you met them, what they're interested in, follow-ups…">
        <textarea name="notes" rows={3} defaultValue={client?.notes ?? ""} className={inputClass} />
      </Field>
    </div>
  );
}
