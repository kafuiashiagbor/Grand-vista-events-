import Link from "next/link";
import type { ReactNode } from "react";
import { labelize } from "@/lib/format";

export const inputClass =
  "w-full rounded-sm border border-line-strong bg-rich px-3 py-2 text-sm text-white placeholder:text-neutral-500 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20";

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
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
      <div>
        <h1 className="font-display text-3xl font-medium text-white sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-neutral-400">{subtitle}</p>}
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
      ? "bg-gold text-black hover:bg-gold-bright"
      : "border border-gold/60 text-gold hover:bg-gold/10";
  return (
    <Link href={href} className={`inline-flex items-center rounded-sm px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] transition-colors ${cls}`}>
      {children}
    </Link>
  );
}

export function Card({ title, children, action }: { title?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-sm border border-line bg-panel p-4 sm:p-6">
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && <h2 className="font-display text-xl font-medium text-white">{title}</h2>}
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
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-[0.12em] text-neutral-400">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-neutral-400">{hint}</span>}
    </label>
  );
}

const tones: Record<string, string> = {
  green: "bg-emerald-500/10 text-emerald-400 ring-emerald-400/30",
  amber: "bg-gold/10 text-gold ring-gold/30",
  red: "bg-red-500/10 text-red-400 ring-red-400/30",
  blue: "bg-sky-500/10 text-sky-400 ring-sky-400/30",
  gray: "bg-white/10 text-neutral-300 ring-white/15",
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
  return <p className="rounded-sm border border-dashed border-line-strong p-6 text-center text-sm text-neutral-400">{children}</p>;
}

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="-mx-4 overflow-x-auto sm:mx-0">
      <table className="min-w-full divide-y divide-line text-sm">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} className="whitespace-nowrap px-4 py-2 text-left text-[11px] font-medium uppercase tracking-[0.15em] text-neutral-500">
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
  return <td className={`whitespace-nowrap px-4 py-2 text-neutral-200 ${className}`}>{children}</td>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="rounded-sm border border-line bg-panel p-4">
      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-gold">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold text-white sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-neutral-400">{hint}</p>}
    </div>
  );
}

export function DetailList({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt className="text-[11px] font-medium uppercase tracking-[0.15em] text-neutral-500">{k}</dt>
          <dd className="mt-0.5 text-sm text-white">{v ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
