import Link from "next/link";
import type { ReactNode } from "react";
import { labelize } from "@/lib/format";

export const inputClass =
  "w-full rounded-xl border border-line-strong bg-white px-3 py-2 text-sm text-bark placeholder:text-dust focus:border-clay focus:outline-none focus:ring-2 focus:ring-clay/20";

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-medium text-bark sm:text-4xl">{title}</h1>
        <Swoosh className="mt-1 h-3 w-28" />
        {subtitle && <p className="mt-1 text-sm text-dust">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function ButtonLink({
  href,
  children,
  variant = "primary",
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary";
}) {
  const cls =
    variant === "primary"
      ? "bg-clay text-white hover:bg-clay-dark"
      : "border border-line-strong bg-panel text-bark-2 hover:bg-sand-deep";
  return (
    <Link href={href} data-magnetic={variant === "primary" ? "" : undefined} className={`inline-flex items-center rounded-full px-5 py-2.5 text-sm font-medium shadow-sm transition-colors ${cls}`}>
      {children}
    </Link>
  );
}

export function Card({ title, children, action }: { title?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section data-reveal className="rounded-2xl border border-line bg-panel p-5 shadow-[0_1px_2px_rgba(58,42,29,0.06)] sm:p-6">
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && (
            <h2 className="flex items-center gap-2 font-display text-xl font-medium text-bark">
              <span aria-hidden className="h-2 w-2 rounded-full bg-clay" />
              {title}
            </h2>
          )}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({
  label,
  children,
  hint,
  className = "",
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-medium text-bark-2">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-dust">{hint}</span>}
    </label>
  );
}

const tones: Record<string, string> = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/25",
  amber: "bg-amber-50 text-amber-800 ring-amber-600/25",
  red: "bg-red-50 text-red-700 ring-red-600/25",
  blue: "bg-sky-50 text-sky-700 ring-sky-600/25",
  gray: "bg-sand-deep text-bark-3 ring-bark/10",
};

export function Badge({ children, tone = "gray" }: { children: ReactNode; tone?: keyof typeof tones }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${tones[tone]}`}>
      {children}
    </span>
  );
}

const statusTone: Record<string, keyof typeof tones> = {
  tentative: "amber",
  confirmed: "green",
  completed: "blue",
  cancelled: "gray",
  unpaid: "red",
  part_paid: "amber",
  deposit_paid: "blue",
  paid: "green",
  open: "red",
  resolved: "green",
  damage: "amber",
  injury: "red",
  complaint: "blue",
};

export function StatusBadge({ value }: { value: string }) {
  return <Badge tone={statusTone[value] ?? "gray"}>{labelize(value)}</Badge>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-line-strong p-6 text-center text-sm text-dust">{children}</p>;
}

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="-mx-4 overflow-x-auto sm:mx-0">
      <table className="min-w-full divide-y divide-line text-sm">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} className="whitespace-nowrap px-4 py-2 text-left text-xs font-medium text-dust">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function Td({ children, className = "" }: { children?: ReactNode; className?: string }) {
  return <td className={`whitespace-nowrap px-4 py-2.5 text-bark-2 ${className}`}>{children}</td>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div data-reveal className="relative overflow-hidden rounded-2xl border border-line bg-panel p-4 shadow-[0_1px_2px_rgba(58,42,29,0.06)]">
      <span aria-hidden className="absolute -right-6 -top-6 h-16 w-16 rounded-full border-[6px] border-ochre/25" />
      <p className="text-sm text-dust">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold text-bark sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-dust">{hint}</p>}
    </div>
  );
}

export function DetailList({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt className="text-xs text-dust">{k}</dt>
          <dd className="mt-0.5 text-sm text-bark">{v ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * The swoosh: the curved stroke from the Grand Vista logo and the hall rug.
 * It is the app's repeating motif (under page titles, on the carousel and the
 * sign-in page), so the pages rhyme visually.
 */
export function Swoosh({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 12" fill="none" aria-hidden className={`gv-swoosh ${className}`}>
      <path d="M2 9 C 30 1, 60 1, 118 6" stroke="var(--color-clay)" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
