import type { Metadata } from "next";
import Image from "next/image";
import { ActionForm } from "@/components/action-form";
import { Field, inputClass } from "@/components/ui";
import { signIn } from "./actions";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  return (
    <main className="relative flex min-h-screen items-center justify-center px-4 py-12">
      <Image src="/hero.jpg" alt="" fill priority className="object-cover" />
      <div className="absolute inset-0 bg-black/75" />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image src="/logo.jpg" alt="Grand Vista Events" width={88} height={88} className="mb-5 rounded-full ring-1 ring-gold/50" />
          <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-gold">Admin portal</p>
          <h1 className="mt-2 font-display text-4xl font-medium text-white">Grand Vista Events</h1>
          <div className="mt-4 h-px w-16 bg-gold/60" />
        </div>
        <div className="rounded-sm border border-line bg-ink/80 p-6 backdrop-blur">
          {error === "not-admin" && (
            <p className="mb-4 rounded-sm bg-red-500/10 px-3 py-2 text-sm text-red-400">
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
