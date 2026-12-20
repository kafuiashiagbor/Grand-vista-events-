import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, Card, Empty, PageHeader, StatusBadge, Table, Td, inputClass } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { bookingRef, formatDateTime, formatMoney } from "@/lib/format";
import type { BookingOverview } from "@/lib/types";

export const metadata: Metadata = { title: "Bookings" };

export default async function BookingsPage({ searchParams }: PageProps<"/bookings">) {
  const sp = await searchParams;
  const view = sp.view === "past" ? "past" : sp.view === "all" ? "all" : "upcoming";
  const status = typeof sp.status === "string" ? sp.status : "";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const { supabase } = await requireAdmin();

  const now = new Date().toISOString();
  let req = supabase.from("booking_overview").select("*");
  if (view === "upcoming") req = req.gte("ends_at", now).order("starts_at");
  else if (view === "past") req = req.lt("ends_at", now).order("starts_at", { ascending: false });
  else req = req.order("starts_at", { ascending: false });
  if (status) req = req.eq("status", status);
  if (q) {
    const like = `%${q.replace(/[%,()]/g, " ")}%`;
    req = req.or(`client_name.ilike.${like},client_phone.ilike.${like},title.ilike.${like},event_type.ilike.${like}`);
  }
  const { data, error } = await req.limit(300).returns<BookingOverview[]>();
  if (error) throw error;

  const tab = (v: string, label: string) => (
    <Link
      href={`/bookings?view=${v}${status ? `&status=${status}` : ""}`}
      className={`rounded-sm px-3 py-1.5 text-sm ${view === v ? "bg-gold/10 font-medium text-gold" : "text-neutral-300 hover:bg-white/10"}`}
    >
      {label}
    </Link>
  );

  return (
    <>
      <PageHeader title="Bookings" action={<ButtonLink href="/bookings/new">New booking</ButtonLink>} />
      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {tab("upcoming", "Upcoming")}
          {tab("past", "Past")}
          {tab("all", "All")}
          <form className="ml-auto flex w-full gap-2 sm:w-auto">
            <input type="hidden" name="view" value={view} />
            <select name="status" defaultValue={status} className={`${inputClass} sm:w-36`}>
              <option value="">Any status</option>
              <option value="tentative">Tentative</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <input name="q" defaultValue={q} placeholder="Search client or event" className={`${inputClass} sm:w-56`} />
            <button className="rounded-sm border border-gold/60 px-4 text-xs font-semibold uppercase tracking-[0.15em] text-gold hover:bg-gold/10">Go</button>
          </form>
        </div>
        {data.length === 0 ? (
          <Empty>No bookings here yet.</Empty>
        ) : (
          <Table head={["Ref", "When", "Client", "Event", "Spaces", "Price", "Payment", "Status"]}>
            {data.map((b) => (
              <tr key={b.id} className="hover:bg-white/5">
                <Td>
                  <Link href={`/bookings/${b.id}`} className="font-medium text-gold hover:underline">
                    {bookingRef(b.booking_no)}
                  </Link>
                </Td>
                <Td>{formatDateTime(b.starts_at)}</Td>
                <Td>{b.client_name}</Td>
                <Td>{b.title ?? b.event_type}</Td>
                <Td>{b.space_names || "—"}</Td>
                <Td>{formatMoney(b.total_price)}</Td>
                <Td>
                  <StatusBadge value={b.payment_status} />
                </Td>
                <Td>
                  <StatusBadge value={b.status} />
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
