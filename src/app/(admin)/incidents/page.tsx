import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, Card, Empty, PageHeader, StatusBadge, Table, Td, inputClass } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { bookingRef, formatDateTime, formatMoney } from "@/lib/format";
import type { Incident } from "@/lib/types";

export const metadata: Metadata = { title: "Incidents" };

type Row = Incident & { bookings: { booking_no: number } | null };

export default async function IncidentsPage({ searchParams }: PageProps<"/incidents">) {
  const sp = await searchParams;
  const type = typeof sp.type === "string" ? sp.type : "";
  const status = typeof sp.status === "string" ? sp.status : "";
  const { supabase } = await requireAdmin();

  let req = supabase.from("incidents").select("*, bookings(booking_no)").order("occurred_at", { ascending: false });
  if (type) req = req.eq("type", type);
  if (status) req = req.eq("status", status);
  const { data, error } = await req.limit(300).returns<Row[]>();
  if (error) throw error;

  return (
    <>
      <PageHeader
        title="Incidents"
        subtitle="Damage, injuries and complaints, with or without a booking."
        action={<ButtonLink href="/incidents/new">Report incident</ButtonLink>}
      />
      <Card>
        <form className="mb-4 flex flex-wrap gap-2">
          <select name="type" defaultValue={type} className={`${inputClass} w-auto`}>
            <option value="">All types</option>
            <option value="damage">Damage</option>
            <option value="injury">Injury</option>
            <option value="complaint">Complaint</option>
          </select>
          <select name="status" defaultValue={status} className={`${inputClass} w-auto`}>
            <option value="">Open and resolved</option>
            <option value="open">Open</option>
            <option value="resolved">Resolved</option>
          </select>
          <button className="rounded-sm border border-gold/60 px-4 text-xs font-semibold uppercase tracking-[0.15em] text-gold hover:bg-gold/10">Filter</button>
        </form>
        {data.length === 0 ? (
          <Empty>No incidents recorded.</Empty>
        ) : (
          <Table head={["When", "Type", "Summary", "Booking", "Cost", "Status"]}>
            {data.map((i) => (
              <tr key={i.id} className="hover:bg-white/5">
                <Td>{formatDateTime(i.occurred_at)}</Td>
                <Td>
                  <StatusBadge value={i.type} />
                </Td>
                <Td>
                  <Link href={`/incidents/${i.id}`} className="font-medium text-gold hover:underline">
                    {i.title}
                  </Link>
                </Td>
                <Td>{i.bookings ? bookingRef(i.bookings.booking_no) : "—"}</Td>
                <Td>{formatMoney(i.estimated_cost)}</Td>
                <Td>
                  <StatusBadge value={i.status} />
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
