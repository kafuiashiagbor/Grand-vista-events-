import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { ButtonLink, Card, DetailList, Empty, Field, PageHeader, StatusBadge, inputClass } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { bookingRef, formatDate, formatDateTime, formatMoney, formatTime, labelize } from "@/lib/format";
import { calendarConfigured } from "@/lib/google-calendar";
import { loadInventoryItems, loadVendors } from "@/lib/lookups";
import type { BookingOverview, BookingStatus } from "@/lib/types";
import {
  addBookingVendorAction,
  addPaymentAction,
  deleteBookingAction,
  deletePaymentAction,
  removeBookingItemAction,
  removeBookingVendorAction,
  setBookingItemAction,
  setBookingStatusAction,
  syncCalendarAction,
} from "../actions";

export const metadata: Metadata = { title: "Booking" };

type Payment = { id: string; amount: number; kind: string; method: string; paid_on: string; reference: string | null; notes: string | null };
type VendorRow = { vendor_id: string; role: string | null; fee: number | null; vendors: { name: string; service: string; phone: string | null } };
type ItemRow = { item_id: string; quantity: number; inventory_items: { name: string; unit: string } };
type IncidentRow = { id: string; type: string; title: string; status: string; occurred_at: string };

const nextSteps: Record<BookingStatus, BookingStatus[]> = {
  tentative: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled"],
  completed: ["confirmed"],
  cancelled: ["tentative"],
};

export default async function BookingPage({ params }: PageProps<"/bookings/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();

  const [{ data: b }, payments, vendorRows, itemRows, incidents, vendors, items] = await Promise.all([
    supabase.from("booking_overview").select("*").eq("id", id).maybeSingle<BookingOverview>(),
    supabase.from("payments").select("*").eq("booking_id", id).order("paid_on").returns<Payment[]>(),
    supabase.from("booking_vendors").select("vendor_id, role, fee, vendors(name, service, phone)").eq("booking_id", id).returns<VendorRow[]>(),
    supabase.from("booking_inventory").select("item_id, quantity, inventory_items(name, unit)").eq("booking_id", id).returns<ItemRow[]>(),
    supabase.from("incidents").select("id, type, title, status, occurred_at").eq("booking_id", id).order("occurred_at").returns<IncidentRow[]>(),
    loadVendors(supabase),
    loadInventoryItems(supabase),
  ]);
  if (!b) notFound();

  const sameDay = formatDate(b.starts_at) === formatDate(b.ends_at);
  const when = sameDay
    ? `${formatDateTime(b.starts_at)} – ${formatTime(b.ends_at)}`
    : `${formatDateTime(b.starts_at)} – ${formatDateTime(b.ends_at)}`;

  return (
    <>
      <PageHeader
        title={`${bookingRef(b.booking_no)} · ${b.title ?? b.event_type}`}
        subtitle={when}
        action={
          <div className="flex flex-wrap gap-2">
            {nextSteps[b.status].map((s) => (
              <ActionForm
                key={s}
                action={setBookingStatusAction.bind(null, b.id, s)}
                submitLabel={`Mark ${s}`}
                className="inline"
                danger={s === "cancelled"}
                confirm={s === "cancelled" ? "Cancel this booking? Its spaces become free for others." : undefined}
              />
            ))}
            <ButtonLink href={`/bookings/${b.id}/edit`} variant="secondary">
              Edit
            </ButtonLink>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Details" action={<StatusBadge value={b.status} />}>
          <DetailList
            items={[
              [
                "Client",
                <Link key="c" href={`/clients/${b.client_id}`} className="text-gold hover:underline">
                  {b.client_name}
                </Link>,
              ],
              ["Phone", <a key="p" href={`tel:${b.client_phone}`} className="hover:underline">{b.client_phone}</a>],
              ["Event type", b.event_type],
              ["Spaces", b.space_names || "—"],
              ["Expected guests", b.guest_count ?? "—"],
              ["Booked on", formatDate(b.created_at)],
            ]}
          />
          {b.notes && <p className="mt-4 whitespace-pre-wrap rounded-sm bg-white/5 p-3 text-sm text-neutral-200">{b.notes}</p>}
        </Card>

        <Card title="Money" action={<StatusBadge value={b.payment_status} />}>
          <DetailList
            items={[
              ["Total price", formatMoney(b.total_price)],
              ["Deposit required", formatMoney(b.deposit_required)],
              ["Paid so far", formatMoney(b.amount_paid)],
              ["Balance due", <strong key="bal">{formatMoney(b.balance_due)}</strong>],
            ]}
          />
          <div className="mt-4">
            {(payments.data ?? []).length > 0 && (
              <ul className="divide-y divide-line border-t border-line">
                {payments.data!.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <div>
                      <p className={p.kind === "refund" ? "font-medium text-red-400" : "font-medium text-white"}>
                        {p.kind === "refund" ? "−" : ""}
                        {formatMoney(p.amount)} <span className="font-normal text-neutral-400">· {labelize(p.kind)}</span>
                      </p>
                      <p className="text-xs text-neutral-500">
                        {formatDate(p.paid_on)} · {labelize(p.method)}
                        {p.reference ? ` · ${p.reference}` : ""}
                      </p>
                    </div>
                    <ActionForm
                      action={deletePaymentAction.bind(null, b.id, p.id)}
                      submitLabel="Remove"
                      className="inline"
                      confirm="Remove this payment?"
                      danger
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-medium text-gold">Record a payment</summary>
            <ActionForm action={addPaymentAction.bind(null, b.id)} submitLabel="Record payment" className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Amount (GHC)">
                <input name="amount" inputMode="decimal" required className={inputClass} />
              </Field>
              <Field label="Date">
                <input name="paid_on" type="date" defaultValue={new Date().toISOString().slice(0, 10)} className={inputClass} />
              </Field>
              <Field label="Type">
                <select name="kind" defaultValue={b.amount_paid > 0 ? "balance" : "deposit"} className={inputClass}>
                  <option value="deposit">Deposit</option>
                  <option value="balance">Balance</option>
                  <option value="other">Other</option>
                  <option value="refund">Refund (money returned)</option>
                </select>
              </Field>
              <Field label="Method">
                <select name="method" className={inputClass}>
                  <option value="mobile_money">Mobile money</option>
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank transfer</option>
                  <option value="card">Card</option>
                  <option value="cheque">Cheque</option>
                </select>
              </Field>
              <Field label="Reference (optional)" className="sm:col-span-2">
                <input name="reference" placeholder="MoMo transaction ID, receipt no…" className={inputClass} />
              </Field>
            </ActionForm>
          </details>
        </Card>

        <Card title="Vendors">
          {(vendorRows.data ?? []).length === 0 ? (
            <Empty>No vendors linked yet.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {vendorRows.data!.map((v) => (
                <li key={v.vendor_id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <div>
                    <Link href={`/vendors/${v.vendor_id}`} className="font-medium text-gold hover:underline">
                      {v.vendors.name}
                    </Link>
                    <span className="text-neutral-400"> · {v.role ?? v.vendors.service}</span>
                    {v.fee != null && <span className="text-neutral-400"> · {formatMoney(v.fee)}</span>}
                  </div>
                  <ActionForm action={removeBookingVendorAction.bind(null, b.id, v.vendor_id)} submitLabel="Remove" className="inline" danger />
                </li>
              ))}
            </ul>
          )}
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-medium text-gold">Add a vendor</summary>
            {vendors.length === 0 ? (
              <p className="mt-2 text-sm text-neutral-400">
                Add vendors to the <Link href="/vendors/new" className="text-gold underline">vendor directory</Link> first.
              </p>
            ) : (
              <ActionForm action={addBookingVendorAction.bind(null, b.id)} submitLabel="Add vendor" className="mt-3 grid gap-3 sm:grid-cols-2">
                <Field label="Vendor" className="sm:col-span-2">
                  <select name="vendor_id" required className={inputClass}>
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} · {v.service}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Role at this event">
                  <input name="role" placeholder="e.g. Catering" className={inputClass} />
                </Field>
                <Field label="Fee (GHC, optional)">
                  <input name="fee" inputMode="decimal" className={inputClass} />
                </Field>
              </ActionForm>
            )}
          </details>
        </Card>

        <Card title="Items set aside">
          {(itemRows.data ?? []).length === 0 ? (
            <Empty>No tables, chairs or cloths set aside yet.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {itemRows.data!.map((r) => (
                <li key={r.item_id} className="flex items-center justify-between py-2 text-sm">
                  <span>
                    <strong>{r.quantity}</strong> {r.inventory_items.name}
                  </span>
                  <ActionForm action={removeBookingItemAction.bind(null, b.id, r.item_id)} submitLabel="Remove" className="inline" danger />
                </li>
              ))}
            </ul>
          )}
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-medium text-gold">Set aside items</summary>
            <ActionForm action={setBookingItemAction.bind(null, b.id)} submitLabel="Save" className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Item">
                <select name="item_id" required className={inputClass}>
                  {items.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name} (own {i.total_quantity})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Quantity" hint="Replaces any amount already set aside">
                <input name="quantity" type="number" min={1} required className={inputClass} />
              </Field>
            </ActionForm>
          </details>
        </Card>

        <Card title="Incidents" action={<ButtonLink href={`/incidents/new?booking=${b.id}`} variant="secondary">Report</ButtonLink>}>
          {(incidents.data ?? []).length === 0 ? (
            <Empty>No incidents for this booking.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {incidents.data!.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <Link href={`/incidents/${i.id}`} className="text-gold hover:underline">
                    {i.title}
                  </Link>
                  <span className="flex gap-1">
                    <StatusBadge value={i.type} />
                    <StatusBadge value={i.status} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Google Calendar">
          <p className="mb-3 text-sm text-neutral-300">
            {!calendarConfigured()
              ? "Not set up yet. Bookings will appear in Google Calendar once the keys are added (see README)."
              : b.status === "cancelled"
                ? "Cancelled bookings are removed from the calendar."
                : b.google_event_id
                  ? "This booking is on the Grand Vista calendar."
                  : "Not on the calendar yet."}
          </p>
          <ActionForm action={syncCalendarAction.bind(null, b.id)} submitLabel="Sync now" className="space-y-3" />
        </Card>
      </div>

      <div className="mt-8 border-t border-line pt-6">
        <ActionForm
          action={deleteBookingAction.bind(null, b.id)}
          submitLabel="Delete booking permanently"
          confirm="Delete this booking and its payments for good? Usually it's better to mark it cancelled."
          danger
        />
      </div>
    </>
  );
}
