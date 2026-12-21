import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { Card, PageHeader } from "@/components/ui";
import { VendorFields } from "@/components/vendor-fields";
import { createVendorAction } from "../actions";

export const metadata: Metadata = { title: "Add vendor" };

export default function NewVendorPage() {
  return (
    <>
      <PageHeader title="Add vendor" />
      <Card>
        <ActionForm action={createVendorAction} submitLabel="Add vendor">
          <VendorFields />
        </ActionForm>
      </Card>
    </>
  );
}
