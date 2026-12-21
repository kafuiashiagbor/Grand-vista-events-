import type { Metadata } from "next";
import Image from "next/image";
import { ActionForm } from "@/components/action-form";
import { Field, Swoosh, inputClass } from "@/components/ui";
import { signIn } from "./actions";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <Image src="/spaces/outdoor-space.jpg" alt="Grand Vista Events Centre and its lawn" fill priority className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-bark/70 via-bark/10 to-transparent" />
        <div className="absolute bottom-10 left-10 right-10 text-white">
          <p className="font-display text-4xl font-medium">Where lifetime memories are created</p>
          <p className="mt-2 text-sm text-white/80">Bookings, inventory and reports for the Grand Vista team.</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex flex-col items-center text-center">
            <Image src="/logo.jpg" alt="Grand Vista Events" width={80} height={80} className="mb-4 rounded-full shadow-md" />
            <h1 className="font-display text-4xl font-semibold text-bark">Welcome back</h1>
            <Swoosh className="mt-1 h-3 w-28" />
            <p className="mt-1 text-sm text-dust">Sign in to the Grand Vista admin</p>
          </div>
          <div className="rounded-t-[56px] rounded-b-2xl border border-line bg-panel px-6 pb-6 pt-10 shadow-sm">
            {error === "not-admin" && (
              <p className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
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
      </div>
    </main>
  );
}
