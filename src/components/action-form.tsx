"use client";

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import type { ActionState } from "@/lib/types";

type Action = (state: ActionState, form: FormData) => Promise<ActionState>;
type Stamped = (ActionState & { at?: number }) | undefined;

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
  // Stamp each result so an error message remounts (and shakes again) even
  // when the same error comes back twice.
  const [state, formAction, pending] = useActionState(
    async (prev: Stamped, form: FormData): Promise<Stamped> => {
      const result = await action(prev, form);
      return result ? { ...result, at: Date.now() } : result;
    },
    undefined,
  );
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form
      ref={formRef}
      className={className}
      onInvalidCapture={(e) => shake(e.target as HTMLElement)}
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
        <p key={state.at} role="alert" className="gv-shake rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state?.ok && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{state.ok}</p>}
      <SubmitButton label={submitLabel} danger={danger} pending={pending} />
    </form>
  );
}

function SubmitButton({ label, danger, pending }: { label: string; danger: boolean; pending: boolean }) {
  const cls = danger
    ? "border border-red-300 bg-panel text-red-700 hover:bg-red-50"
    : "bg-clay text-white hover:bg-clay-dark";
  return (
    <button
      type="submit"
      data-magnetic={danger ? undefined : ""}
      disabled={pending}
      className={`inline-flex items-center rounded-full px-5 py-2.5 text-sm font-medium shadow-sm transition-colors disabled:opacity-60 ${cls}`}
    >
      {pending ? "Saving…" : label}
    </button>
  );
}

/** Replays the shake animation on a field the browser rejected (e.g. a required field left empty). */
function shake(el: HTMLElement) {
  el.classList.remove("gv-shake");
  void el.offsetWidth; // restart the animation
  el.classList.add("gv-shake");
  el.addEventListener("animationend", () => el.classList.remove("gv-shake"), { once: true });
}
