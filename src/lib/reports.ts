import "server-only";
import type { requireAdmin } from "@/lib/auth";
import type { BookingOverview } from "@/lib/types";

type Supabase = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

/** "2027-01" -> [start, end) ISO timestamps. Ghana is UTC+0 all year. */
export function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, 1));
  const end = new Date(Date.UTC(y, m, 1));
  return { start: start.toISOString(), end: end.toISOString(), startDate: start.toISOString().slice(0, 10), endDate: end.toISOString().slice(0, 10) };
}

export function isMonth(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function shiftMonth(month: string, by: number) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
}

export function monthLabel(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}

export async function bookingsInMonth(supabase: Supabase, month: string) {
  const { start, end } = monthRange(month);
  const { data, error } = await supabase
    .from("booking_overview")
    .select("*")
    .gte("starts_at", start)
    .lt("starts_at", end)
    .order("starts_at")
    .returns<BookingOverview[]>();
  if (error) throw error;
  return data;
}

type Group = { key: string; label: string; count: number; value: number; paid: number };

export function groupBookings(bookings: BookingOverview[], by: (b: BookingOverview) => [string, string]) {
  const map = new Map<string, Group>();
  for (const b of bookings) {
    const [key, label] = by(b);
    const g = map.get(key) ?? { key, label, count: 0, value: 0, paid: 0 };
    g.count += 1;
    g.value += Number(b.total_price);
    g.paid += Number(b.amount_paid);
    map.set(key, g);
  }
  return [...map.values()].sort((a, b) => b.value - a.value);
}
