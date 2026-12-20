import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, Card, Empty, PageHeader, Table, Td, inputClass } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Clients" };

export default async function ClientsPage({ searchParams }: PageProps<"/clients">) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";
  const { supabase } = await requireAdmin();

  let req = supabase
    .from("clients")
    .select("id, full_name, phone, email, organisation, created_at, bookings(count)")
    .order("full_name");
  if (query) {
    const like = `%${query.replace(/[%,()]/g, " ")}%`;
    req = req.or(`full_name.ilike.${like},phone.ilike.${like},organisation.ilike.${like},email.ilike.${like}`);
  }
  const { data: clients, error } = await req;
  if (error) throw error;

  return (
    <>
      <PageHeader
        title="Clients"
        subtitle="Everyone who has booked or might book."
        action={<ButtonLink href="/clients/new">Add client</ButtonLink>}
      />
      <Card>
        <form className="mb-4">
          <input name="q" defaultValue={query} placeholder="Search by name, phone, email or organisation" className={inputClass} />
        </form>
        {clients.length === 0 ? (
          <Empty>{query ? "No clients match that search." : "No clients yet."}</Empty>
        ) : (
          <Table head={["Name", "Phone", "Organisation", "Bookings", "Added"]}>
            {clients.map((c) => (
              <tr key={c.id} className="hover:bg-stone-50">
                <Td>
                  <Link href={`/clients/${c.id}`} className="font-medium text-amber-800 hover:underline">
                    {c.full_name}
                  </Link>
                </Td>
                <Td>{c.phone}</Td>
                <Td>{c.organisation ?? "—"}</Td>
                <Td>{(c.bookings as unknown as { count: number }[])[0]?.count ?? 0}</Td>
                <Td>{formatDate(c.created_at)}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
