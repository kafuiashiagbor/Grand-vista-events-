import Link from "next/link";
import { Card, Swoosh, Empty, PageHeader, Stat, StatusBadge } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { bookingRef, currentMonth, formatDate, formatDateTime, formatMoney, formatTime } from "@/lib/format";
import { bookingsInMonth } from "@/lib/reports";
import { SpaceCylinder } from "@/components/space-cylinder";
import { SpacePhoto } from "@/components/space-photo";
import { spacePhoto } from "@/lib/space-images";
import type { BookingOverview, Incident, Space } from "@/lib/types";

type SpaceUse = {
  space_id: string;
  bookings: { id: string; booking_no: number; title: string | null; starts_at: string; ends_at: string; status: string; clients: { full_name: string } };
};

export default async function Dashboard() {
  const { supabase, name } = await requireAdmin();
  const now = new Date().toISOString();

  // "Today" in Ghana time (UTC+0).
  const dayStart = new Date(now.slice(0, 10) + "T00:00:00Z").toISOString();
  const dayEnd = new Date(new Date(dayStart).getTime() + 86400_000).toISOString();

  const [upcoming, owing, incidents, month, spaces, uses] = await Promise.all([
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
    supabase.from("spaces").select("*").eq("is_active", true).order("base_price", { ascending: false, nullsFirst: false }).returns<Space[]>(),
    supabase
      .from("booking_spaces")
      .select("space_id, bookings!inner(id, booking_no, title, starts_at, ends_at, status, clients!inner(full_name))")
      .eq("is_blocking", true)
      .gte("bookings.ends_at", dayStart)
      .limit(200)
      .returns<SpaceUse[]>(),
  ]);

  const spaceStatus = (spaceId: string) => {
    const mine = (uses.data ?? [])
      .filter((u) => u.space_id === spaceId)
      .sort((a, b) => a.bookings.starts_at.localeCompare(b.bookings.starts_at));
    const today = mine.find((u) => u.bookings.starts_at < dayEnd && u.bookings.ends_at > dayStart);
    const next = mine.find((u) => u.bookings.starts_at >= dayEnd);
    return { today, next };
  };

  const active = month.filter((b) => b.status !== "cancelled");
  const value = active.reduce((s, b) => s + Number(b.total_price), 0);
  const paid = active.reduce((s, b) => s + Number(b.amount_paid), 0);

  return (
    <>
      <PageHeader
        title={name ? `Hello, ${name.split(" ")[0]}` : "Dashboard"}
        subtitle="What's coming up at Grand Vista."
      />

      <section data-reveal className="mb-8 overflow-hidden rounded-[2rem] border border-line bg-gradient-to-b from-sand-deep/70 to-panel px-4 pb-6 pt-6 sm:px-8">
        <div className="mb-2 text-center">
          <h2 className="font-display text-2xl font-semibold text-bark sm:text-3xl">What would you like to book?</h2>
          <Swoosh className="mx-auto mt-1 h-3 w-32" />
          <p className="mt-1 text-sm text-dust">Spin through the spaces and tap Book to start.</p>
        </div>
        <SpaceCylinder
          spaces={(spaces.data ?? []).map((s) => {
            const { today, next } = spaceStatus(s.id);
            return {
              id: s.id,
              name: s.name,
              photo: spacePhoto(s.name),
              price: s.base_price != null ? formatMoney(s.base_price) : "Price not set yet",
              bookedToday: Boolean(today),
              note: next ? `Next: ${formatDate(next.bookings.starts_at)}` : "Nothing booked ahead",
            };
          })}
        />
      </section>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Events this month" value={active.length} />
        <Stat label="Booked value this month" value={formatMoney(value)} />
        <Stat label="Collected on them" value={formatMoney(paid)} />
        <Stat label="Open incidents" value={incidents.data?.length ?? 0} />
      </div>

      <section className="mb-6">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-bark">
            <span aria-hidden className="h-2 w-2 rounded-full bg-clay" />
            Spaces today
          </h2>
          <Link href="/spaces" className="text-sm text-clay hover:underline">
            Prices and details
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5">
          {(spaces.data ?? []).map((s) => {
            const { today, next } = spaceStatus(s.id);
            return (
              <div key={s.id} data-reveal className="flex flex-col overflow-hidden rounded-t-[64px] rounded-b-2xl border border-line bg-panel p-1.5 shadow-[0_1px_2px_rgba(58,42,29,0.06)]">
                <SpacePhoto name={s.name} className="aspect-[16/10] rounded-t-[58px] rounded-b-xl" sizes="(min-width: 1280px) 240px, 50vw" />
                <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-bark sm:text-base">{s.name}</p>
                    {today ? (
                      <span className="rounded-full bg-clay/10 px-2 py-0.5 text-xs font-medium text-clay">Booked</span>
                    ) : (
                      <span className="rounded-full bg-moss/10 px-2 py-0.5 text-xs font-medium text-moss">Free</span>
                    )}
                  </div>
                  <p className="flex-1 text-xs text-dust">
                    {today ? (
                      <Link href={`/bookings/${today.bookings.id}`} className="hover:text-clay">
                        {today.bookings.clients.full_name} until {formatTime(today.bookings.ends_at)}
                      </Link>
                    ) : next ? (
                      <Link href={`/bookings/${next.bookings.id}`} className="hover:text-clay">
                        Next: {formatDateTime(next.bookings.starts_at)}
                      </Link>
                    ) : (
                      "Nothing booked ahead"
                    )}
                  </p>
                  <Link
                    href={`/bookings/new?space=${s.id}`}
                    className="mt-1 rounded-full border border-line-strong py-1.5 text-center text-sm text-bark-2 hover:border-clay hover:text-clay"
                  >
                    Book
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Next events" action={<Link href="/bookings" className="text-sm text-clay hover:underline">All bookings</Link>}>
          {!upcoming.data?.length ? (
            <Empty>No upcoming events.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {upcoming.data.map((b) => (
                <li key={b.id} className="py-2">
                  <Link href={`/bookings/${b.id}`} className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-bark">
                        {b.title ?? b.event_type} · {b.client_name}
                      </p>
                      <p className="text-xs text-dust">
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
            <ul className="divide-y divide-line">
              {owing.data.map((b) => (
                <li key={b.id} className="py-2">
                  <Link href={`/bookings/${b.id}`} className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-bark">
                        {bookingRef(b.booking_no)} · {b.client_name}
                      </p>
                      <p className="text-xs text-dust">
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

        <Card title="Open incidents" action={<Link href="/incidents/new" className="text-sm text-clay hover:underline">Report one</Link>}>
          {!incidents.data?.length ? (
            <Empty>No open incidents.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {incidents.data.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <Link href={`/incidents/${i.id}`} className="text-clay hover:underline">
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
