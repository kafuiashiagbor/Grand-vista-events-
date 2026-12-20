import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, Card, Empty, PageHeader, Stat, StatusBadge, Table, Td } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { bookingRef, currentMonth, formatDateTime, formatMoney, labelize } from "@/lib/format";
import { bookingsInMonth, groupBookings, isMonth, monthLabel, monthRange, shiftMonth } from "@/lib/reports";

export const metadata: Metadata = { title: "Reports" };

type Payment = { amount: number; kind: string; method: string; paid_on: string };

function net(p: Payment) {
  return p.kind === "refund" ? -Number(p.amount) : Number(p.amount);
}

export default async function ReportsPage({ searchParams }: PageProps<"/reports">) {
  const sp = await searchParams;
  const month = isMonth(sp.month) ? sp.month : currentMonth();
  const { supabase } = await requireAdmin();

  const yearStart = shiftMonth(month, -11);
  const [bookings, payments, trendBookings] = await Promise.all([
    bookingsInMonth(supabase, month),
    supabase
      .from("payments")
      .select("amount, kind, method, paid_on")
      .gte("paid_on", monthRange(yearStart).startDate)
      .lt("paid_on", monthRange(month).endDate)
      .returns<Payment[]>(),
    supabase
      .from("bookings")
      .select("starts_at, total_price, status")
      .gte("starts_at", monthRange(yearStart).start)
      .lt("starts_at", monthRange(month).end)
      .neq("status", "cancelled"),
  ]);

  const active = bookings.filter((b) => b.status !== "cancelled");
  const cancelled = bookings.length - active.length;
  const bookedValue = active.reduce((s, b) => s + Number(b.total_price), 0);
  const collected = active.reduce((s, b) => s + Number(b.amount_paid), 0);
  const outstanding = active.reduce((s, b) => s + Math.max(Number(b.balance_due), 0), 0);

  const allPayments = payments.data ?? [];
  const monthPayments = allPayments.filter((p) => p.paid_on.startsWith(month));
  const cashIn = monthPayments.reduce((s, p) => s + net(p), 0);
  const byMethod = new Map<string, number>();
  for (const p of monthPayments) byMethod.set(p.method, (byMethod.get(p.method) ?? 0) + net(p));

  const byType = groupBookings(active, (b) => [b.event_type_id, b.event_type]);
  const byClient = groupBookings(active, (b) => [b.client_id, b.client_name]).slice(0, 10);

  const trend = Array.from({ length: 12 }, (_, i) => {
    const m = shiftMonth(yearStart, i);
    const bs = (trendBookings.data ?? []).filter((b) => (b.starts_at as string).startsWith(m));
    return {
      month: m,
      count: bs.length,
      value: bs.reduce((s, b) => s + Number(b.total_price), 0),
      cash: allPayments.filter((p) => p.paid_on.startsWith(m)).reduce((s, p) => s + net(p), 0),
    };
  }).reverse();

  return (
    <>
      <PageHeader
        title={`Report · ${monthLabel(month)}`}
        subtitle="Bookings are counted in the month the event takes place. Cash received is counted on the day it was paid."
        action={
          <div className="flex flex-wrap gap-2">
            <ButtonLink href={`/reports?month=${shiftMonth(month, -1)}`} variant="secondary">
              ← {monthLabel(shiftMonth(month, -1))}
            </ButtonLink>
            <ButtonLink href={`/reports?month=${shiftMonth(month, 1)}`} variant="secondary">
              {monthLabel(shiftMonth(month, 1))} →
            </ButtonLink>
            <a
              href={`/reports/export?month=${month}`}
              className="inline-flex items-center rounded-sm bg-gold px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-black hover:bg-gold-bright"
            >
              Download CSV
            </a>
          </div>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Events" value={active.length} hint={cancelled ? `${cancelled} cancelled` : undefined} />
        <Stat label="Booked value" value={formatMoney(bookedValue)} />
        <Stat label="Collected on these" value={formatMoney(collected)} />
        <Stat label="Still owed" value={formatMoney(outstanding)} />
        <Stat label="Cash received this month" value={formatMoney(cashIn)} hint="All payments dated this month" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="By event type">
          {byType.length === 0 ? (
            <Empty>No events this month.</Empty>
          ) : (
            <Table head={["Event type", "Events", "Value", "Paid"]}>
              {byType.map((g) => (
                <tr key={g.key}>
                  <Td>{g.label}</Td>
                  <Td>{g.count}</Td>
                  <Td>{formatMoney(g.value)}</Td>
                  <Td>{formatMoney(g.paid)}</Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>

        <Card title="Top clients">
          {byClient.length === 0 ? (
            <Empty>No events this month.</Empty>
          ) : (
            <Table head={["Client", "Events", "Value", "Paid"]}>
              {byClient.map((g) => (
                <tr key={g.key}>
                  <Td>
                    <Link href={`/clients/${g.key}`} className="text-gold hover:underline">
                      {g.label}
                    </Link>
                  </Td>
                  <Td>{g.count}</Td>
                  <Td>{formatMoney(g.value)}</Td>
                  <Td>{formatMoney(g.paid)}</Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>

        <Card title="Cash received by method">
          {byMethod.size === 0 ? (
            <Empty>No payments recorded this month.</Empty>
          ) : (
            <Table head={["Method", "Amount"]}>
              {[...byMethod.entries()].map(([m, v]) => (
                <tr key={m}>
                  <Td>{labelize(m)}</Td>
                  <Td>{formatMoney(v)}</Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>

        <Card title="Last 12 months">
          <Table head={["Month", "Events", "Booked value", "Cash received"]}>
            {trend.map((t) => (
              <tr key={t.month} className={t.month === month ? "bg-gold/10" : ""}>
                <Td>
                  <Link href={`/reports?month=${t.month}`} className="text-gold hover:underline">
                    {monthLabel(t.month)}
                  </Link>
                </Td>
                <Td>{t.count}</Td>
                <Td>{formatMoney(t.value)}</Td>
                <Td>{formatMoney(t.cash)}</Td>
              </tr>
            ))}
          </Table>
        </Card>
      </div>

      <div className="mt-6">
        <Card title={`All bookings in ${monthLabel(month)}`}>
          {bookings.length === 0 ? (
            <Empty>No bookings this month.</Empty>
          ) : (
            <Table head={["Ref", "When", "Client", "Event", "Price", "Paid", "Balance", "Payment", "Status"]}>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <Td>
                    <Link href={`/bookings/${b.id}`} className="text-gold hover:underline">
                      {bookingRef(b.booking_no)}
                    </Link>
                  </Td>
                  <Td>{formatDateTime(b.starts_at)}</Td>
                  <Td>{b.client_name}</Td>
                  <Td>{b.event_type}</Td>
                  <Td>{formatMoney(b.total_price)}</Td>
                  <Td>{formatMoney(b.amount_paid)}</Td>
                  <Td>{formatMoney(b.balance_due)}</Td>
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
      </div>
    </>
  );
}
