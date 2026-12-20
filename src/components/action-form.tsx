"use client";

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import type { ActionState } from "@/lib/types";

type Action = (state: ActionState, form: FormData) => Promise<ActionState>;

/**
 * A form that runs a server action and shows its error or success message.
 *
 * We submit through onSubmit rather than <form action>, because React clears
 * every field after a form action finishes. That would wipe a long booking
 * form just because the hall was already taken. Fields are only cleared after
 * a successful save that stays on the same page (e.g. "Record payment").
 */
export function ActionForm({
  action,
  children,
  submitLabel = "Save",
  className = "space-y-4",
  confirm,
  danger = false,
}: {
  action: Action;
  children?: ReactNode;
  submitLabel?: string;
  className?: string;
  confirm?: string;
  danger?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form
      ref={formRef}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending) return;
        if (confirm && !window.confirm(confirm)) return;
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
    >
      {children}
      {state?.error && (
        <p role="alert" className="rounded-sm bg-red-500/10 px-3 py-2 text-sm text-red-400">
          {state.error}
        </p>
      )}
      {state?.ok && <p className="rounded-sm bg-emerald-500/10 px-3 py-2 text-sm text-emerald-400">{state.ok}</p>}
      <SubmitButton label={submitLabel} danger={danger} pending={pending} />
    </form>
  );
}

function SubmitButton({ label, danger, pending }: { label: string; danger: boolean; pending: boolean }) {
  const cls = danger
    ? "border border-red-500/50 bg-panel text-red-400 hover:bg-red-500/10"
    : "bg-gold text-black hover:bg-gold-bright";
  return (
    <button
      type="submit"
      disabled={pending}
      className={`inline-flex items-center rounded-sm px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] transition-colors disabled:opacity-60 ${cls}`}
    >
      {pending ? "Saving…" : label}
    </button>
  );
}
