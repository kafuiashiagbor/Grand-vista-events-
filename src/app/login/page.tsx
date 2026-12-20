import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { Field, inputClass } from "@/components/ui";
import { signIn } from "./actions";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-700">Grand Vista</p>
          <h1 className="mt-1 text-2xl font-semibold">Events Centre Admin</h1>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
          {error === "not-admin" && (
            <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              That account is not an admin. Sign in with an admin account.
            </p>
          )}
          <ActionForm action={signIn} submitLabel="Sign in">
            <Field label="Email">
              <input name="email" type="email" autoComplete="email" required className={inputClass} />
            </Field>
            <Field label="Password">
              <input name="password" type="password" autoComplete="current-password" required className={inputClass} />
            </Field>
          </ActionForm>
        </div>
      </div>
    </main>
  );
}
