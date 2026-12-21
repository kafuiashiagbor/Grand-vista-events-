// Small helpers for reading FormData in server actions.

export function text(form: FormData, key: string): string | null {
  const v = form.get(key);
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t === "" ? null : t;
}

export function required(form: FormData, key: string, label: string): string {
  const v = text(form, key);
  if (!v) throw new FormError(`${label} is required.`);
  return v;
}

export function num(form: FormData, key: string): number | null {
  const v = text(form, key);
  if (v === null) return null;
  const n = Number(v.replace(/,/g, ""));
  if (Number.isNaN(n)) throw new FormError(`${key.replace(/_/g, " ")} must be a number.`);
  return n;
}

export class FormError extends Error {}

/** Turns a Postgres / Supabase error into a sentence an admin can act on. */
export function friendlyDbError(error: { message: string; code?: string } | null): string {
  if (!error) return "Something went wrong.";
  if (error.code === "23P01" || error.message.includes("no_double_booking")) {
    return "That space is already booked for part of this time. Pick another time or space, or cancel the other booking first.";
  }
  if (error.code === "23503") {
    return "This record is still used elsewhere (for example by a booking), so it can't be removed.";
  }
  if (error.code === "23505") return "That already exists.";
  if (error.message.includes("bookings_time_order")) return "The end time must be after the start time.";
  if (error.message.includes("bookings_deposit_le_price")) return "The deposit can't be more than the total price.";
  return error.message;
}
