import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { IncidentFields } from "@/components/incident-fields";
import { Card, Field, PageHeader, StatusBadge, inputClass } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { loadIncidentFormData } from "@/lib/incident-lookups";
import type { Incident } from "@/lib/types";
import { reopenIncidentAction, resolveIncidentAction, updateIncidentAction } from "../actions";

export const metadata: Metadata = { title: "Incident" };

export default async function IncidentPage({ params }: PageProps<"/incidents/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const [{ data: incident }, formData] = await Promise.all([
    supabase.from("incidents").select("*").eq("id", id).maybeSingle<Incident>(),
    loadIncidentFormData(supabase),
  ]);
  if (!incident) notFound();

  return (
    <>
      <PageHeader
        title={incident.title}
        subtitle={
          <span className="flex items-center gap-2">
            <StatusBadge value={incident.type} /> <StatusBadge value={incident.status} /> {formatDateTime(incident.occurred_at)}
          </span>
        }
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card title="Details">
            <ActionForm action={updateIncidentAction.bind(null, incident.id)}>
              <IncidentFields incident={incident} {...formData} />
            </ActionForm>
          </Card>
        </div>
        <div className="space-y-6">
          {incident.booking_id && (
            <Card title="Booking">
              <Link href={`/bookings/${incident.booking_id}`} className="text-sm text-amber-800 hover:underline">
                Open the linked booking
              </Link>
            </Card>
          )}
          {incident.status === "open" ? (
            <Card title="Resolve">
              <ActionForm action={resolveIncidentAction.bind(null, incident.id)} submitLabel="Mark resolved">
                <Field label="What was done">
                  <textarea name="resolution" rows={3} required className={inputClass} placeholder="Client paid for damage / first aid given / apologised…" />
                </Field>
              </ActionForm>
            </Card>
          ) : (
            <Card title="Resolved">
              <p className="mb-1 text-xs text-stone-500">{formatDateTime(incident.resolved_at)}</p>
              <p className="mb-4 whitespace-pre-wrap text-sm">{incident.resolution}</p>
              <ActionForm action={reopenIncidentAction.bind(null, incident.id)} submitLabel="Reopen" danger />
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
