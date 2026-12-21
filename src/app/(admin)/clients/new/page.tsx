import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { ClientFields } from "@/components/client-fields";
import { Card, PageHeader } from "@/components/ui";
import { createClientAction } from "../actions";

export const metadata: Metadata = { title: "Add client" };

export default function NewClientPage() {
  return (
    <>
      <PageHeader title="Add client" />
      <Card>
        <ActionForm action={createClientAction} submitLabel="Add client">
          <ClientFields />
        </ActionForm>
      </Card>
    </>
  );
}
