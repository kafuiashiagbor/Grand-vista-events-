import { Field, inputClass } from "@/components/ui";
import type { Vendor } from "@/lib/types";

export const VENDOR_SERVICES = [
  "Catering",
  "Decor",
  "DJ / Sound",
  "Live band",
  "MC",
  "Photography",
  "Videography",
  "Cake",
  "Drinks / Bar",
  "Lighting",
  "Security",
  "Ushers",
  "Cleaning",
  "Rentals",
  "Other",
];

export function VendorFields({ vendor }: { vendor?: Partial<Vendor> }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Business name">
        <input name="name" required defaultValue={vendor?.name ?? ""} className={inputClass} />
      </Field>
      <Field label="Service">
        <input name="service" required list="vendor-services" defaultValue={vendor?.service ?? ""} className={inputClass} />
        <datalist id="vendor-services">
          {VENDOR_SERVICES.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </Field>
      <Field label="Contact person">
        <input name="contact_person" defaultValue={vendor?.contact_person ?? ""} className={inputClass} />
      </Field>
      <Field label="Phone">
        <input name="phone" type="tel" defaultValue={vendor?.phone ?? ""} className={inputClass} />
      </Field>
      <Field label="Email">
        <input name="email" type="email" defaultValue={vendor?.email ?? ""} className={inputClass} />
      </Field>
      <Field label="Notes" className="sm:col-span-2" hint="Rates, quality, where you met them…">
        <textarea name="notes" rows={3} defaultValue={vendor?.notes ?? ""} className={inputClass} />
      </Field>
    </div>
  );
}
