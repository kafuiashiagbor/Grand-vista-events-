import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Card, Empty, Field, PageHeader, Table, Td, inputClass } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { bookingRef, formatDate, formatDateTime } from "@/lib/format";
import { loadInventoryItems } from "@/lib/lookups";
import { addItemAction, adjustStockAction } from "./actions";

export const metadata: Metadata = { title: "Inventory" };

type Allocation = {
  item_id: string;
  quantity: number;
  bookings: { id: string; booking_no: number; starts_at: string; ends_at: string; status: string; clients: { full_name: string } };
};
type Adjustment = { id: string; change: number; reason: string; created_at: string; inventory_items: { name: string } };

export default async function InventoryPage() {
  const { supabase } = await requireAdmin();
  const now = new Date();
  const in30 = new Date(now.getTime() + 30 * 86400_000);

  const [items, allocations, adjustments] = await Promise.all([
    loadInventoryItems(supabase),
    supabase
      .from("booking_inventory")
      .select("item_id, quantity, bookings!inner(id, booking_no, starts_at, ends_at, status, clients!inner(full_name))")
      .neq("bookings.status", "cancelled")
      .gte("bookings.ends_at", now.toISOString())
      .lte("bookings.starts_at", in30.toISOString())
      .returns<Allocation[]>(),
    supabase
      .from("inventory_adjustments")
      .select("id, change, reason, created_at, inventory_items(name)")
      .order("created_at", { ascending: false })
      .limit(15)
      .returns<Adjustment[]>(),
  ]);

  const upcoming = (allocations.data ?? []).sort((a, b) => a.bookings.starts_at.localeCompare(b.bookings.starts_at));
  const itemName = new Map(items.map((i) => [i.id, i.name]));

  return (
    <>
      <PageHeader title="Inventory" subtitle="What Grand Vista owns, and what is set aside for events in the next 30 days." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Stock">
            {items.length === 0 ? (
              <Empty>No items yet.</Empty>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {items.map((i) => {
                  const nextUse = upcoming.find((a) => a.item_id === i.id);
                  return (
                    <div key={i.id} className="rounded-sm border border-line p-4">
                      <p className="text-sm text-neutral-400">{i.name}</p>
                      <p className="font-display text-3xl font-semibold text-white">
                        {i.total_quantity} <span className="text-sm font-normal text-neutral-400">{i.unit}</span>
                      </p>
                      <p className="mt-1 text-xs text-neutral-400">
                        {nextUse
                          ? `Next use: ${nextUse.quantity} on ${formatDate(nextUse.bookings.starts_at)}`
                          : "Not set aside for anything soon"}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card title="Set aside for upcoming events">
            {upcoming.length === 0 ? (
              <Empty>Nothing set aside in the next 30 days. Set items aside from a booking page.</Empty>
            ) : (
              <Table head={["When", "Booking", "Client", "Item", "Qty"]}>
                {upcoming.map((a) => (
                  <tr key={`${a.bookings.id}-${a.item_id}`}>
                    <Td>{formatDateTime(a.bookings.starts_at)}</Td>
                    <Td>
                      <Link href={`/bookings/${a.bookings.id}`} className="text-gold hover:underline">
                        {bookingRef(a.bookings.booking_no)}
                      </Link>
                    </Td>
                    <Td>{a.bookings.clients.full_name}</Td>
                    <Td>{itemName.get(a.item_id)}</Td>
                    <Td>{a.quantity}</Td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>

          <Card title="Recent stock changes">
            {(adjustments.data ?? []).length === 0 ? (
              <Empty>No changes recorded yet.</Empty>
            ) : (
              <Table head={["Date", "Item", "Change", "Reason"]}>
                {adjustments.data!.map((a) => (
                  <tr key={a.id}>
                    <Td>{formatDate(a.created_at)}</Td>
                    <Td>{a.inventory_items.name}</Td>
                    <Td className={a.change < 0 ? "text-red-400" : "text-emerald-400"}>
                      {a.change > 0 ? "+" : ""}
                      {a.change}
                    </Td>
                    <Td className="whitespace-normal">{a.reason}</Td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Add or remove stock">
            <ActionForm action={adjustStockAction} submitLabel="Update stock">
              <Field label="Item">
                <select name="item_id" required className={inputClass}>
                  {items.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Add / remove">
                  <select name="direction" className={inputClass}>
                    <option value="add">Add</option>
                    <option value="remove">Remove</option>
                  </select>
                </Field>
                <Field label="How many">
                  <input name="amount" type="number" min={1} required className={inputClass} />
                </Field>
              </div>
              <Field label="Reason">
                <input name="reason" required placeholder="Bought 50 new chairs / 3 tables broken…" className={inputClass} />
              </Field>
            </ActionForm>
          </Card>

          <Card title="New kind of item">
            <ActionForm action={addItemAction} submitLabel="Add item">
              <Field label="Name">
                <input name="name" required placeholder="e.g. Chair covers" className={inputClass} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Unit">
                  <input name="unit" defaultValue="pcs" className={inputClass} />
                </Field>
                <Field label="Starting quantity">
                  <input name="quantity" type="number" min={0} defaultValue={0} className={inputClass} />
                </Field>
              </div>
            </ActionForm>
          </Card>
        </div>
      </div>
    </>
  );
}
