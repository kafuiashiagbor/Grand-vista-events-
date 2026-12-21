import "server-only";
import type { requireAdmin } from "@/lib/auth";
import type { BookingOption } from "@/components/incident-fields";
import type { Space } from "@/lib/types";
import { loadInventoryItems } from "@/lib/lookups";

type Supabase = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

export async function loadIncidentFormData(supabase: Supabase) {
  const [bookings, spaces, items] = await Promise.all([
    supabase
      .from("booking_overview")
      .select("id, booking_no, starts_at, client_name")
      .order("starts_at", { ascending: false })
      .limit(200)
      .returns<BookingOption[]>(),
    supabase.from("spaces").select("*").order("name").returns<Space[]>(),
    loadInventoryItems(supabase),
  ]);
  return { bookings: bookings.data ?? [], spaces: spaces.data ?? [], items };
}
