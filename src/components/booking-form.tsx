import { ActionForm } from "@/components/action-form";
import { Field, inputClass } from "@/components/ui";
import { formatMoney, isoToLocalInput } from "@/lib/format";
import type { ActionState, BookingOverview, Client, EventType, Space } from "@/lib/types";

type Props = {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  clients: Pick<Client, "id" | "full_name" | "phone">[];
  eventTypes: EventType[];
  spaces: Space[];
  booking?: BookingOverview;
  selectedSpaceIds?: string[];
  defaultClientId?: string;
  submitLabel: string;
};

export function BookingForm({
  action,
  clients,
  eventTypes,
  spaces,
  booking,
  selectedSpaceIds = [],
  defaultClientId,
  submitLabel,
}: Props) {
  return (
    <ActionForm action={action} submitLabel={submitLabel} className="space-y-6">
      <fieldset className="space-y-4">
        <legend className="mb-3 font-display text-xl font-medium text-gold">Client</legend>
        <Field label="Existing client">
          <select name="client_id" defaultValue={booking?.client_id ?? defaultClientId ?? ""} className={inputClass}>
            <option value="">— New client (fill in below) —</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.full_name} · {c.phone}
              </option>
            ))}
          </select>
        </Field>
        {!booking && (
          <div className="grid gap-4 rounded-sm bg-white/5 p-3 sm:grid-cols-2">
            <Field label="New client name" hint="Only if not in the list above">
              <input name="new_client_name" className={inputClass} />
            </Field>
            <Field label="New client phone">
              <input name="new_client_phone" type="tel" className={inputClass} />
            </Field>
          </div>
        )}
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 font-display text-xl font-medium text-gold">Event</legend>
        <Field label="Event type">
          <select name="event_type_id" required defaultValue={booking?.event_type_id ?? ""} className={inputClass}>
            <option value="" disabled>
              Choose…
            </option>
            {eventTypes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Event name (optional)" hint="e.g. Kofi & Ama's wedding">
          <input name="title" defaultValue={booking?.title ?? ""} className={inputClass} />
        </Field>
        <Field label="Starts">
          <input name="starts_at" type="datetime-local" required defaultValue={isoToLocalInput(booking?.starts_at)} className={inputClass} />
        </Field>
        <Field label="Ends">
          <input name="ends_at" type="datetime-local" required defaultValue={isoToLocalInput(booking?.ends_at)} className={inputClass} />
        </Field>
        <Field label="Expected guests">
          <input name="guest_count" type="number" min={1} defaultValue={booking?.guest_count ?? ""} className={inputClass} />
        </Field>
        <Field label="Status">
          <select name="status" defaultValue={booking?.status ?? "tentative"} className={inputClass}>
            <option value="tentative">Tentative (holding the date)</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </Field>
      </fieldset>

      <fieldset>
        <legend className="mb-3 font-display text-xl font-medium text-gold">Spaces</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {spaces.map((s) => (
            <label key={s.id} className="flex items-center gap-3 rounded-sm border border-line px-3 py-2 text-sm has-[:checked]:border-gold has-[:checked]:bg-gold/10">
              <input
                type="checkbox"
                name="space_ids"
                value={s.id}
                defaultChecked={selectedSpaceIds.includes(s.id)}
                className="h-4 w-4 accent-gold"
              />
              <span className="flex-1 font-medium">{s.name}</span>
              <span className="text-neutral-400">{s.base_price != null ? formatMoney(s.base_price) : "price not set"}</span>
            </label>
          ))}
        </div>
        <p className="mt-2 text-xs text-neutral-400">A space cannot be booked twice for overlapping times. The system will stop you.</p>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 font-display text-xl font-medium text-gold">Money</legend>
        <Field label="Total price (GHC)" hint="Leave blank to use the listed price of the chosen spaces">
          <input name="total_price" inputMode="decimal" defaultValue={booking?.total_price ?? ""} className={inputClass} />
        </Field>
        <Field label="Deposit required (GHC)">
          <input name="deposit_required" inputMode="decimal" defaultValue={booking?.deposit_required ?? ""} className={inputClass} />
        </Field>
        <p className="text-xs text-neutral-400 sm:col-span-2">
          Payment status (unpaid, deposit paid, paid) is worked out from the payments you record on the booking page.
        </p>
      </fieldset>

      <Field label="Notes">
        <textarea name="notes" rows={3} defaultValue={booking?.notes ?? ""} className={inputClass} />
      </Field>
    </ActionForm>
  );
}
