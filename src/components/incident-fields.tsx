import { Field, inputClass } from "@/components/ui";
import { bookingRef, formatDate, isoToLocalInput } from "@/lib/format";
import type { Incident, InventoryItem, Space } from "@/lib/types";

export type BookingOption = { id: string; booking_no: number; starts_at: string; client_name: string };

export function IncidentFields({
  incident,
  bookings,
  spaces,
  items,
  defaultBookingId,
}: {
  incident?: Incident;
  bookings: BookingOption[];
  spaces: Space[];
  items: InventoryItem[];
  defaultBookingId?: string;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Type">
        <select name="type" required defaultValue={incident?.type ?? "damage"} className={inputClass}>
          <option value="damage">Damage</option>
          <option value="injury">Injury</option>
          <option value="complaint">Complaint</option>
        </select>
      </Field>
      <Field label="When it happened">
        <input
          name="occurred_at"
          type="datetime-local"
          defaultValue={isoToLocalInput(incident?.occurred_at ?? new Date().toISOString())}
          className={inputClass}
        />
      </Field>
      <Field label="Short summary" className="sm:col-span-2">
        <input name="title" required defaultValue={incident?.title ?? ""} placeholder="e.g. 4 chairs broken during dancing" className={inputClass} />
      </Field>
      <Field label="What happened" className="sm:col-span-2">
        <textarea name="description" rows={4} defaultValue={incident?.description ?? ""} className={inputClass} />
      </Field>
      <Field label="Linked booking (optional)" className="sm:col-span-2">
        <select name="booking_id" defaultValue={incident?.booking_id ?? defaultBookingId ?? ""} className={inputClass}>
          <option value="">Not linked to a booking</option>
          {bookings.map((b) => (
            <option key={b.id} value={b.id}>
              {bookingRef(b.booking_no)} · {formatDate(b.starts_at)} · {b.client_name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Where (optional)">
        <select name="space_id" defaultValue={incident?.space_id ?? ""} className={inputClass}>
          <option value="">—</option>
          {spaces.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Reported by (optional)">
        <input name="reported_by" defaultValue={incident?.reported_by ?? ""} className={inputClass} />
      </Field>
      <Field label="Item affected (optional)">
        <select name="inventory_item_id" defaultValue={incident?.inventory_item_id ?? ""} className={inputClass}>
          <option value="">—</option>
          {items.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="How many">
        <input name="quantity_affected" type="number" min={1} defaultValue={incident?.quantity_affected ?? ""} className={inputClass} />
      </Field>
      <Field label="Estimated cost (GHC, optional)">
        <input name="estimated_cost" inputMode="decimal" defaultValue={incident?.estimated_cost ?? ""} className={inputClass} />
      </Field>
    </div>
  );
}
