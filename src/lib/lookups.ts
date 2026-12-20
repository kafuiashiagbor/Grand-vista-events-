import "server-only";
import type { requireAdmin } from "@/lib/auth";
import type { Client, EventType, InventoryItem, Space, Vendor } from "@/lib/types";

type Supabase = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

export async function loadBookingFormData(supabase: Supabase) {
  const [clients, eventTypes, spaces] = await Promise.all([
    supabase.from("clients").select("id, full_name, phone").order("full_name").returns<Pick<Client, "id" | "full_name" | "phone">[]>(),
    supabase.from("event_types").select("id, name").order("name").returns<EventType[]>(),
    supabase.from("spaces").select("*").eq("is_active", true).order("base_price", { ascending: false, nullsFirst: false }).returns<Space[]>(),
  ]);
  return { clients: clients.data ?? [], eventTypes: eventTypes.data ?? [], spaces: spaces.data ?? [] };
}

export async function loadVendors(supabase: Supabase) {
  const { data } = await supabase.from("vendors").select("*").order("name").returns<Vendor[]>();
  return data ?? [];
}

export async function loadInventoryItems(supabase: Supabase) {
  const { data } = await supabase.from("inventory_items").select("*").order("name").returns<InventoryItem[]>();
  return data ?? [];
}
