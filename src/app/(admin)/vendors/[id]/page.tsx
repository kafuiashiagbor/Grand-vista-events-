import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Card, Empty, PageHeader, StatusBadge, Table, Td } from "@/components/ui";
import { VendorFields } from "@/components/vendor-fields";
import { requireAdmin } from "@/lib/auth";
import { bookingRef, formatDateTime, formatMoney } from "@/lib/format";
import type { Vendor } from "@/lib/types";
import { deleteVendorAction, updateVendorAction } from "../actions";

export const metadata: Metadata = { title: "Vendor" };

type Row = {
  role: string | null;
  fee: number | null;
  bookings: { id: string; booking_no: number; starts_at: string; status: string; clients: { full_name: string } };
};

export default async function VendorPage({ params }: PageProps<"/vendors/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();

  const [{ data: vendor }, { data: rows }] = await Promise.all([
    supabase.from("vendors").select("*").eq("id", id).maybeSingle<Vendor>(),
    supabase
      .from("booking_vendors")
      .select("role, fee, bookings!inner(id, booking_no, starts_at, status, clients!inner(full_name))")
      .eq("vendor_id", id)
      .returns<Row[]>(),
  ]);
  if (!vendor) notFound();
  const events = (rows ?? []).sort((a, b) => b.bookings.starts_at.localeCompare(a.bookings.starts_at));

  return (
    <>
      <PageHeader title={vendor.name} subtitle={`${vendor.service}${vendor.phone ? ` · ${vendor.phone}` : ""}`} />
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <Card title={`Events worked (${events.length})`}>
            {events.length === 0 ? (
              <Empty>Not linked to any booking yet. Add vendors from a booking page.</Empty>
            ) : (
              <Table head={["Ref", "Date", "Client", "Role", "Fee", "Status"]}>
                {events.map((r) => (
                  <tr key={r.bookings.id}>
                    <Td>
                      <Link className="font-medium text-amber-800 hover:underline" href={`/bookings/${r.bookings.id}`}>
                        {bookingRef(r.bookings.booking_no)}
                      </Link>
                    </Td>
                    <Td>{formatDateTime(r.bookings.starts_at)}</Td>
                    <Td>{r.bookings.clients.full_name}</Td>
                    <Td>{r.role ?? "—"}</Td>
                    <Td>{formatMoney(r.fee)}</Td>
                    <Td>
                      <StatusBadge value={r.bookings.status} />
                    </Td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>
        </div>
        <div className="space-y-6 lg:col-span-2">
          <Card title="Details">
            <ActionForm action={updateVendorAction.bind(null, vendor.id)}>
              <VendorFields vendor={vendor} />
            </ActionForm>
          </Card>
          {events.length === 0 && (
            <Card title="Remove vendor">
              <ActionForm
                action={deleteVendorAction.bind(null, vendor.id)}
                submitLabel="Delete vendor"
                confirm={`Delete ${vendor.name}? This can't be undone.`}
                danger
              />
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
