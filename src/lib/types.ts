export type BookingStatus = "tentative" | "confirmed" | "completed" | "cancelled";
export type PaymentStatus = "unpaid" | "part_paid" | "deposit_paid" | "paid";

export type BookingOverview = {
  id: string;
  booking_no: number;
  title: string | null;
  starts_at: string;
  ends_at: string;
  guest_count: number | null;
  total_price: number;
  deposit_required: number;
  status: BookingStatus;
  notes: string | null;
  google_event_id: string | null;
  created_at: string;
  client_id: string;
  client_name: string;
  client_phone: string;
  event_type_id: string;
  event_type: string;
  space_names: string;
  amount_paid: number;
  balance_due: number;
  payment_status: PaymentStatus;
};

export type Client = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  organisation: string | null;
  notes: string | null;
  created_at: string;
};

export type Vendor = {
  id: string;
  name: string;
  service: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
  created_at: string;
};

export type Space = {
  id: string;
  name: string;
  kind: "hall" | "outdoor" | "room";
  base_price: number | null;
  capacity: number | null;
  is_active: boolean;
  notes: string | null;
};

export type EventType = { id: string; name: string };

export type InventoryItem = {
  id: string;
  name: string;
  unit: string;
  total_quantity: number;
  notes: string | null;
};

export type Incident = {
  id: string;
  type: "damage" | "injury" | "complaint";
  title: string;
  description: string | null;
  occurred_at: string;
  booking_id: string | null;
  space_id: string | null;
  inventory_item_id: string | null;
  quantity_affected: number | null;
  estimated_cost: number | null;
  reported_by: string | null;
  status: "open" | "resolved";
  resolution: string | null;
  resolved_at: string | null;
};

export type ActionState = { error?: string; ok?: string } | undefined;
