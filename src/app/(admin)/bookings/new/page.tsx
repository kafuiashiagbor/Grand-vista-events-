import type { Metadata } from "next";
import { BookingForm } from "@/components/booking-form";
import { Card, PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { loadBookingFormData } from "@/lib/lookups";
import { createBookingAction } from "../actions";

export const metadata: Metadata = { title: "New booking" };

export default async function NewBookingPage({ searchParams }: PageProps<"/bookings/new">) {
  const { client, space } = await searchParams;
  const { supabase } = await requireAdmin();
  const data = await loadBookingFormData(supabase);
  return (
    <>
      <PageHeader title="New booking" />
      <Card>
        <BookingForm
          action={createBookingAction}
          {...data}
          defaultClientId={typeof client === "string" ? client : undefined}
          selectedSpaceIds={typeof space === "string" ? [space] : []}
          submitLabel="Create booking"
        />
      </Card>
    </>
  );
}
