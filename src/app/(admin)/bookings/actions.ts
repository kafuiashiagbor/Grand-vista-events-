"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { run } from "@/lib/actions";
import { requireAdmin } from "@/lib/auth";
import { FormError, friendlyDbError, num, required, text } from "@/lib/forms";
import { bookingRef, formatDateTime, localInputToIso } from "@/lib/format";
import { deleteCalendarEvent, syncBookingToCalendar } from "@/lib/google-calendar";
import type { ActionState, BookingStatus } from "@/lib/types";

type Supabase = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

const STATUSES: BookingStatus[] = ["tentative", "confirmed", "completed", "cancelled"];

/** Explains which existing booking is in the way when a space is taken. */
async function describeClash(supabase: Supabase, spaceIds: string[], start: string, end: string) {
  const { data } = await supabase
    .from("booking_spaces")
    .select("spaces!inner(name), bookings!inner(booking_no, starts_at, ends_at, clients!inner(full_name))")
    .in("space_id", spaceIds)
    .eq("is_blocking", true)
    .overlaps("during", `[${start},${end})`)
    .limit(3)
    .returns<
      {
        spaces: { name: string };
        bookings: { booking_no: number; starts_at: string; ends_at: string; clients: { full_name: string } };
      }[]
    >();
  if (!data?.length) return null;
  const list = data
    .map(
      (r) =>
        `${r.spaces.name} is booked by ${r.bookings.clients.full_name} (${bookingRef(r.bookings.booking_no)}, ${formatDateTime(r.bookings.starts_at)} to ${formatDateTime(r.bookings.ends_at)})`,
    )
    .join("; ");
  return `Double booking blocked. ${list}.`;
}

async function readBooking(supabase: Supabase, form: FormData) {
  // Either pick an existing client or type a new one's name and phone.
  let clientId = text(form, "client_id");
  let createdClientId: string | null = null;
  const newName = text(form, "new_client_name");
  const newPhone = text(form, "new_client_phone");
  if (!clientId) {
    if (!newName || !newPhone) throw new FormError("Choose a client, or enter a new client's name and phone.");
    const { data, error } = await supabase
      .from("clients")
      .insert({ full_name: newName, phone: newPhone })
      .select("id")
      .single();
    if (error) throw new FormError(friendlyDbError(error));
    clientId = data.id as string;
    createdClientId = clientId;
  }

  const startsAt = localInputToIso(required(form, "starts_at", "Start"));
  const endsAt = localInputToIso(required(form, "ends_at", "End"));
  if (endsAt <= startsAt) throw new FormError("The end time must be after the start time.");

  const spaceIds = form.getAll("space_ids").map(String).filter(Boolean);
  if (spaceIds.length === 0) throw new FormError("Choose at least one space.");

  let totalPrice = num(form, "total_price");
  if (totalPrice === null) {
    // Default to the listed prices of the chosen spaces.
    const { data: spaces } = await supabase.from("spaces").select("base_price").in("id", spaceIds);
    totalPrice = (spaces ?? []).reduce((sum, s) => sum + Number(s.base_price ?? 0), 0);
  }
  const deposit = num(form, "deposit_required") ?? 0;
  if (deposit > totalPrice) throw new FormError("The deposit can't be more than the total price.");

  const status = (text(form, "status") ?? "tentative") as BookingStatus;
  if (!STATUSES.includes(status)) throw new FormError("Unknown status.");

  const args = {
    p_client_id: clientId,
    p_event_type_id: required(form, "event_type_id", "Event type"),
    p_title: text(form, "title"),
    p_starts_at: startsAt,
    p_ends_at: endsAt,
    p_guest_count: num(form, "guest_count"),
    p_total_price: totalPrice,
    p_deposit_required: deposit,
    p_status: status,
    p_notes: text(form, "notes"),
    p_space_ids: spaceIds,
  };
  return { args, createdClientId };
}

async function save(id: string | null, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const { args, createdClientId } = await readBooking(supabase, form);
  const { data, error } = await supabase.rpc("save_booking", { p_id: id, ...args });
  if (error) {
    // Don't leave behind a client we only just created for this booking.
    if (createdClientId) await supabase.from("clients").delete().eq("id", createdClientId);
    if (error.code === "23P01") {
      const clash = await describeClash(supabase, args.p_space_ids, args.p_starts_at, args.p_ends_at);
      throw new FormError(clash ?? friendlyDbError(error));
    }
    throw new FormError(friendlyDbError(error));
  }
  const bookingId = data as string;
  await syncBookingToCalendar(supabase, bookingId);
  revalidatePath("/", "layout");
  redirect(`/bookings/${bookingId}`);
}

export async function createBookingAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run(() => save(null, form));
}

export async function updateBookingAction(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  return run(() => save(id, form));
}

export async function setBookingStatusAction(id: string, status: BookingStatus): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { error } = await supabase.from("bookings").update({ status }).eq("id", id);
    if (error) throw new FormError(friendlyDbError(error));
    await syncBookingToCalendar(supabase, id);
    revalidatePath("/", "layout");
    return { ok: `Marked ${status}.` };
  });
}

export async function deleteBookingAction(id: string): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { data: b } = await supabase.from("bookings").select("google_event_id").eq("id", id).maybeSingle();
    const { error } = await supabase.from("bookings").delete().eq("id", id);
    if (error) throw new FormError(friendlyDbError(error));
    await deleteCalendarEvent(b?.google_event_id ?? null);
    revalidatePath("/", "layout");
    redirect("/bookings");
  });
}

export async function syncCalendarAction(id: string): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const result = await syncBookingToCalendar(supabase, id);
    revalidatePath(`/bookings/${id}`);
    if (result.ok === "skipped") return { error: "Google Calendar isn't set up yet. See the README." };
    if (result.ok === false) return { error: `Google Calendar said: ${result.error}` };
    return { ok: "Google Calendar is up to date." };
  });
}

// --- Payments ---------------------------------------------------------------

export async function addPaymentAction(bookingId: string, _: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const amount = num(form, "amount");
    if (!amount || amount <= 0) throw new FormError("Enter an amount above zero.");
    const { error } = await supabase.from("payments").insert({
      booking_id: bookingId,
      amount,
      kind: text(form, "kind") ?? "deposit",
      method: text(form, "method") ?? "cash",
      paid_on: text(form, "paid_on") ?? undefined,
      reference: text(form, "reference"),
      notes: text(form, "notes"),
    });
    if (error) throw new FormError(friendlyDbError(error));
    await syncBookingToCalendar(supabase, bookingId);
    revalidatePath("/", "layout");
    return { ok: "Payment recorded." };
  });
}

export async function deletePaymentAction(bookingId: string, paymentId: string): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { error } = await supabase.from("payments").delete().eq("id", paymentId);
    if (error) throw new FormError(friendlyDbError(error));
    await syncBookingToCalendar(supabase, bookingId);
    revalidatePath("/", "layout");
  });
}

// --- Vendors on a booking -----------------------------------------------------

export async function addBookingVendorAction(bookingId: string, _: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { error } = await supabase.from("booking_vendors").upsert({
      booking_id: bookingId,
      vendor_id: required(form, "vendor_id", "Vendor"),
      role: text(form, "role"),
      fee: num(form, "fee"),
    });
    if (error) throw new FormError(friendlyDbError(error));
    revalidatePath(`/bookings/${bookingId}`);
    return { ok: "Vendor added." };
  });
}

export async function removeBookingVendorAction(bookingId: string, vendorId: string): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { error } = await supabase.from("booking_vendors").delete().eq("booking_id", bookingId).eq("vendor_id", vendorId);
    if (error) throw new FormError(friendlyDbError(error));
    revalidatePath(`/bookings/${bookingId}`);
  });
}

// --- Inventory on a booking ---------------------------------------------------

export async function setBookingItemAction(bookingId: string, _: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const quantity = num(form, "quantity");
    if (!quantity || quantity <= 0 || !Number.isInteger(quantity)) throw new FormError("Enter a whole number above zero.");
    const { error } = await supabase.from("booking_inventory").upsert({
      booking_id: bookingId,
      item_id: required(form, "item_id", "Item"),
      quantity,
    });
    if (error) throw new FormError(friendlyDbError(error));
    revalidatePath("/", "layout");
    return { ok: "Items set aside." };
  });
}

export async function removeBookingItemAction(bookingId: string, itemId: string): Promise<ActionState> {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { error } = await supabase.from("booking_inventory").delete().eq("booking_id", bookingId).eq("item_id", itemId);
    if (error) throw new FormError(friendlyDbError(error));
    revalidatePath("/", "layout");
  });
}
