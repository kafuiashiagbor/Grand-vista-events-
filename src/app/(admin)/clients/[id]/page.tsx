import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { ClientFields } from "@/components/client-fields";
import { ButtonLink, Card, Empty, PageHeader, StatusBadge, Table, Td } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { bookingRef, formatDateTime, formatMoney } from "@/lib/format";
import type { BookingOverview, Client } from "@/lib/types";
import { deleteClientAction, updateClientAction } from "../actions";

export const metadata: Metadata = { title: "Client" };

export default async function ClientPage({ params }: PageProps<"/clients/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();

  const [{ data: client }, { data: bookings }] = await Promise.all([
    supabase.from("clients").select("*").eq("id", id).maybeSingle<Client>(),
    supabase.from("booking_overview").select("*").eq("client_id", id).order("starts_at", { ascending: false }).returns<BookingOverview[]>(),
  ]);
  if (!client) notFound();

  const active = (bookings ?? []).filter((b) => b.status !== "cancelled");
  const totalValue = active.reduce((s, b) => s + Number(b.total_price), 0);
  const totalPaid = active.reduce((s, b) => s + Number(b.amount_paid), 0);

  return (
    <>
      <PageHeader
        title={client.full_name}
        subtitle={`${client.phone}${client.organisation ? ` · ${client.organisation}` : ""}`}
        action={<ButtonLink href={`/bookings/new?client=${client.id}`}>New booking</ButtonLink>}
      />
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Card title={`Bookings (${bookings?.length ?? 0})`}>
            <p className="mb-3 text-sm text-stone-600">
              Booked value {formatMoney(totalValue)} · paid {formatMoney(totalPaid)}
            </p>
            {!bookings?.length ? (
              <Empty>No bookings yet.</Empty>
            ) : (
              <Table head={["Ref", "Date", "Event", "Price", "Status"]}>
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <Td>
                      <Link className="font-medium text-amber-800 hover:underline" href={`/bookings/${b.id}`}>
                        {bookingRef(b.booking_no)}
                      </Link>
                    </Td>
                    <Td>{formatDateTime(b.starts_at)}</Td>
                    <Td>{b.event_type}</Td>
                    <Td>{formatMoney(b.total_price)}</Td>
                    <Td>
                      <StatusBadge value={b.status} />
                    </Td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>
        </div>
        <div className="space-y-6 lg:col-span-2">
          <Card title="Details">
            <ActionForm action={updateClientAction.bind(null, client.id)}>
              <ClientFields client={client} />
            </ActionForm>
          </Card>
          {!bookings?.length && (
            <Card title="Remove client">
              <ActionForm
                action={deleteClientAction.bind(null, client.id)}
                submitLabel="Delete client"
                confirm={`Delete ${client.full_name}? This can't be undone.`}
                danger
              />
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
