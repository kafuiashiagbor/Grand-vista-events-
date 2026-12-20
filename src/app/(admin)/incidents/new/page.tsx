import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { IncidentFields } from "@/components/incident-fields";
import { Card, PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { loadIncidentFormData } from "@/lib/incident-lookups";
import { createIncidentAction } from "../actions";

export const metadata: Metadata = { title: "Report incident" };

export default async function NewIncidentPage({ searchParams }: PageProps<"/incidents/new">) {
  const { booking } = await searchParams;
  const { supabase } = await requireAdmin();
  const data = await loadIncidentFormData(supabase);
  return (
    <>
      <PageHeader title="Report incident" />
      <Card>
        <ActionForm action={createIncidentAction} submitLabel="Save incident">
          <IncidentFields {...data} defaultBookingId={typeof booking === "string" ? booking : undefined} />
        </ActionForm>
      </Card>
    </>
  );
}
