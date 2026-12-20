import { requireAdmin } from "@/lib/auth";
import { bookingRef, currentMonth } from "@/lib/format";
import { bookingsInMonth, isMonth } from "@/lib/reports";

function csvCell(value: unknown) {
  const s = value === null || value === undefined ? "" : String(value);
  // Quote everything, and stop spreadsheet apps treating text as a formula.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const param = new URL(request.url).searchParams.get("month");
  const month = isMonth(param) ? param : currentMonth();
  const { supabase } = await requireAdmin();
  const bookings = await bookingsInMonth(supabase, month);

  const header = ["Ref", "Starts", "Ends", "Client", "Phone", "Event type", "Event name", "Spaces", "Guests", "Price (GHC)", "Deposit required", "Paid", "Balance", "Payment status", "Status"];
  const rows = bookings.map((b) => [
    bookingRef(b.booking_no),
    b.starts_at,
    b.ends_at,
    b.client_name,
    b.client_phone,
    b.event_type,
    b.title,
    b.space_names,
    b.guest_count,
    b.total_price,
    b.deposit_required,
    b.amount_paid,
    b.balance_due,
    b.payment_status,
    b.status,
  ]);
  const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="grand-vista-bookings-${month}.csv"`,
    },
  });
}
