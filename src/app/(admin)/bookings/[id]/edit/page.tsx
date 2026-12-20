import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingForm } from "@/components/booking-form";
import { Card, PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { bookingRef } from "@/lib/format";
import { loadBookingFormData } from "@/lib/lookups";
import type { BookingOverview } from "@/lib/types";
import { updateBookingAction } from "../../actions";

export const metadata: Metadata = { title: "Edit booking" };

export default async function EditBookingPage({ params }: PageProps<"/bookings/[id]/edit">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const [{ data: booking }, { data: spaces }, formData] = await Promise.all([
    supabase.from("booking_overview").select("*").eq("id", id).maybeSingle<BookingOverview>(),
    supabase.from("booking_spaces").select("space_id").eq("booking_id", id),
    loadBookingFormData(supabase),
  ]);
  if (!booking) notFound();

  return (
    <>
      <PageHeader title={`Edit ${bookingRef(booking.booking_no)}`} subtitle={booking.client_name} />
      <Card>
        <BookingForm
          action={updateBookingAction.bind(null, booking.id)}
          {...formData}
          booking={booking}
          selectedSpaceIds={(spaces ?? []).map((s) => s.space_id as string)}
          submitLabel="Save changes"
        />
      </Card>
    </>
  );
}
