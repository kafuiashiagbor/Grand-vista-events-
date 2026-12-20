import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, Card, Empty, PageHeader, Table, Td, inputClass } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Vendors" };

export default async function VendorsPage({ searchParams }: PageProps<"/vendors">) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";
  const { supabase } = await requireAdmin();

  let req = supabase
    .from("vendors")
    .select("id, name, service, contact_person, phone, booking_vendors(count)")
    .order("service")
    .order("name");
  if (query) {
    const like = `%${query.replace(/[%,()]/g, " ")}%`;
    req = req.or(`name.ilike.${like},service.ilike.${like},contact_person.ilike.${like},phone.ilike.${like}`);
  }
  const { data: vendors, error } = await req;
  if (error) throw error;

  return (
    <>
      <PageHeader
        title="Vendors"
        subtitle="Caterers, decorators, DJs and everyone else you work with."
        action={<ButtonLink href="/vendors/new">Add vendor</ButtonLink>}
      />
      <Card>
        <form className="mb-4">
          <input name="q" defaultValue={query} placeholder="Search by name, service, contact or phone" className={inputClass} />
        </form>
        {vendors.length === 0 ? (
          <Empty>{query ? "No vendors match that search." : "No vendors yet."}</Empty>
        ) : (
          <Table head={["Name", "Service", "Contact", "Phone", "Events"]}>
            {vendors.map((v) => (
              <tr key={v.id} className="hover:bg-stone-50">
                <Td>
                  <Link href={`/vendors/${v.id}`} className="font-medium text-amber-800 hover:underline">
                    {v.name}
                  </Link>
                </Td>
                <Td>{v.service}</Td>
                <Td>{v.contact_person ?? "—"}</Td>
                <Td>{v.phone ?? "—"}</Td>
                <Td>{(v.booking_vendors as unknown as { count: number }[])[0]?.count ?? 0}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
