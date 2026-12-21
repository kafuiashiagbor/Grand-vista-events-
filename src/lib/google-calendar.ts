import "server-only";
import { JWT } from "google-auth-library";
import type { SupabaseClient } from "@supabase/supabase-js";
import { bookingRef, formatMoney, TIME_ZONE } from "@/lib/format";
import type { BookingOverview } from "@/lib/types";

// Bookings are copied to a Google Calendar using a Google service account.
// See README.md ("Google Calendar") for the one-time setup. If the three
// environment variables are not set, syncing is silently skipped.

const SCOPES = ["https://www.googleapis.com/auth/calendar.events"];

export function calendarConfigured() {
  return Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      process.env.GOOGLE_PRIVATE_KEY &&
      process.env.GOOGLE_CALENDAR_ID,
  );
}

function client() {
  return new JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY!.replace(/\\n/g, "\n"),
    scopes: SCOPES,
  });
}

function eventsUrl(eventId?: string) {
  const cal = encodeURIComponent(process.env.GOOGLE_CALENDAR_ID!);
  const base = `https://www.googleapis.com/calendar/v3/calendars/${cal}/events`;
  return eventId ? `${base}/${encodeURIComponent(eventId)}` : base;
}

function toEvent(b: BookingOverview) {
  const statusTag = b.status === "tentative" ? " (tentative)" : "";
  return {
    summary: `${bookingRef(b.booking_no)} ${b.event_type}: ${b.client_name}${statusTag}`,
    location: b.space_names ? `Grand Vista Events Centre: ${b.space_names}` : "Grand Vista Events Centre",
    description: [
      b.title ? `Event: ${b.title}` : null,
      `Client: ${b.client_name} (${b.client_phone})`,
      b.guest_count ? `Guests: ${b.guest_count}` : null,
      `Price: ${formatMoney(b.total_price)}`,
      `Paid: ${formatMoney(b.amount_paid)} (${b.payment_status.replace(/_/g, " ")})`,
      `Status: ${b.status}`,
    ]
      .filter(Boolean)
      .join("\n"),
    start: { dateTime: b.starts_at, timeZone: TIME_ZONE },
    end: { dateTime: b.ends_at, timeZone: TIME_ZONE },
    status: b.status === "tentative" ? "tentative" : "confirmed",
  };
}

export type SyncResult = { ok: true } | { ok: false; error: string } | { ok: "skipped" };

/**
 * Creates, updates or deletes the Google Calendar event for one booking so it
 * matches the database. Cancelled bookings are removed from the calendar.
 * Never throws: a calendar problem must not stop a booking being saved.
 */
export async function syncBookingToCalendar(
  supabase: SupabaseClient,
  bookingId: string,
): Promise<SyncResult> {
  if (!calendarConfigured()) return { ok: "skipped" };

  try {
    const { data: b, error } = await supabase
      .from("booking_overview")
      .select("*")
      .eq("id", bookingId)
      .maybeSingle<BookingOverview>();
    if (error) throw error;

    const auth = client();

    // Booking deleted or cancelled: remove the event if there is one.
    if (!b || b.status === "cancelled") {
      if (b?.google_event_id) {
        const res = await auth.fetch(eventsUrl(b.google_event_id), { method: "DELETE" }).catch((e) => e?.response);
        if (res && res.status && ![200, 204, 404, 410].includes(res.status)) {
          throw new Error(`Google Calendar delete failed (${res.status})`);
        }
        await supabase.from("bookings").update({ google_event_id: null }).eq("id", b.id);
      }
      return { ok: true };
    }

    const body = JSON.stringify(toEvent(b));
    const headers = { "Content-Type": "application/json" };

    if (b.google_event_id) {
      try {
        await auth.fetch(eventsUrl(b.google_event_id), { method: "PUT", body, headers });
        return { ok: true };
      } catch (e: unknown) {
        const status = (e as { response?: { status?: number } })?.response?.status;
        if (status !== 404 && status !== 410) throw e;
        // The event was deleted in Google Calendar; fall through and recreate it.
      }
    }

    const res = await auth.fetch<{ id: string }>(eventsUrl(), { method: "POST", body, headers });
    await supabase.from("bookings").update({ google_event_id: res.data.id }).eq("id", b.id);
    return { ok: true };
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("Google Calendar sync failed", bookingId, message);
    return { ok: false, error: message };
  }
}

/** Deletes an event by id (used when a booking row is deleted). */
export async function deleteCalendarEvent(eventId: string | null) {
  if (!eventId || !calendarConfigured()) return;
  try {
    await client().fetch(eventsUrl(eventId), { method: "DELETE" });
  } catch (e) {
    console.error("Google Calendar delete failed", eventId, e);
  }
}
