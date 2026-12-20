import Link from "next/link";
import { ButtonLink, Card, Empty, PageHeader, Stat, StatusBadge } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { bookingRef, currentMonth, formatDateTime, formatMoney } from "@/lib/format";
import { bookingsInMonth } from "@/lib/reports";
import type { BookingOverview, Incident } from "@/lib/types";

export default async function Dashboard() {
  const { supabase, name } = await requireAdmin();
  const now = new Date().toISOString();

  const [upcoming, owing, incidents, month] = await Promise.all([
    supabase
      .from("booking_overview")
      .select("*")
      .gte("ends_at", now)
      .neq("status", "cancelled")
      .order("starts_at")
      .limit(8)
      .returns<BookingOverview[]>(),
    supabase
      .from("booking_overview")
      .select("*")
      .neq("status", "cancelled")
      .neq("payment_status", "paid")
      .gt("balance_due", 0)
      .order("starts_at")
      .limit(8)
      .returns<BookingOverview[]>(),
    supabase.from("incidents").select("*").eq("status", "open").order("occurred_at", { ascending: false }).limit(5).returns<Incident[]>(),
    bookingsInMonth(supabase, currentMonth()),
  ]);

  const active = month.filter((b) => b.status !== "cancelled");
  const value = active.reduce((s, b) => s + Number(b.total_price), 0);
  const paid = active.reduce((s, b) => s + Number(b.amount_paid), 0);

  return (
    <>
      <PageHeader
        title={name ? `Hello, ${name.split(" ")[0]}` : "Dashboard"}
        subtitle="What's coming up at Grand Vista."
        action={<ButtonLink href="/bookings/new">New booking</ButtonLink>}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Events this month" value={active.length} />
        <Stat label="Booked value this month" value={formatMoney(value)} />
        <Stat label="Collected on them" value={formatMoney(paid)} />
        <Stat label="Open incidents" value={incidents.data?.length ?? 0} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Next events" action={<Link href="/bookings" className="text-sm text-amber-800 hover:underline">All bookings</Link>}>
          {!upcoming.data?.length ? (
            <Empty>No upcoming events.</Empty>
          ) : (
            <ul className="divide-y divide-stone-100">
              {upcoming.data.map((b) => (
                <li key={b.id} className="py-2">
                  <Link href={`/bookings/${b.id}`} className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-stone-900">
                        {b.title ?? b.event_type} · {b.client_name}
                      </p>
                      <p className="text-xs text-stone-500">
                        {formatDateTime(b.starts_at)} · {b.space_names || "no space"}
                      </p>
                    </div>
                    <StatusBadge value={b.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Money owed">
          {!owing.data?.length ? (
            <Empty>Everyone has paid in full.</Empty>
          ) : (
            <ul className="divide-y divide-stone-100">
              {owing.data.map((b) => (
                <li key={b.id} className="py-2">
                  <Link href={`/bookings/${b.id}`} className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-stone-900">
                        {bookingRef(b.booking_no)} · {b.client_name}
                      </p>
                      <p className="text-xs text-stone-500">
                        {formatDateTime(b.starts_at)} · owes {formatMoney(b.balance_due)}
                      </p>
                    </div>
                    <StatusBadge value={b.payment_status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Open incidents" action={<Link href="/incidents/new" className="text-sm text-amber-800 hover:underline">Report one</Link>}>
          {!incidents.data?.length ? (
            <Empty>No open incidents.</Empty>
          ) : (
            <ul className="divide-y divide-stone-100">
              {incidents.data.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <Link href={`/incidents/${i.id}`} className="text-amber-800 hover:underline">
                    {i.title}
                  </Link>
                  <StatusBadge value={i.type} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
