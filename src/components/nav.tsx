"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/bookings", label: "Bookings" },
  { href: "/clients", label: "Clients" },
  { href: "/vendors", label: "Vendors" },
  { href: "/inventory", label: "Inventory" },
  { href: "/incidents", label: "Incidents" },
  { href: "/reports", label: "Reports" },
  { href: "/spaces", label: "Spaces" },
];

export function Nav({ signOut, email }: { signOut: () => Promise<void>; email: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-ink/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex shrink-0 items-center gap-3">
          <Image src="/logo.jpg" alt="" width={44} height={44} className="rounded-full ring-1 ring-gold/40" priority />
          <span className="leading-tight">
            <span className="block font-display text-lg text-white">Grand Vista Events</span>
            <span className="block text-[10px] uppercase tracking-[0.25em] text-gold">Admin</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-5 xl:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`border-b py-1 text-[11px] font-medium uppercase tracking-[0.2em] transition-colors ${
                isActive(l.href) ? "border-gold text-gold" : "border-transparent text-neutral-300 hover:text-gold"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-4 xl:flex">
          <span className="max-w-40 truncate text-xs text-neutral-500">{email}</span>
          <form action={signOut}>
            <button className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-300 hover:text-gold">Sign out</button>
          </form>
        </div>
        <button
          className="rounded-sm border border-gold/60 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold xl:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>
      {open && (
        <nav className="border-t border-line px-4 py-3 xl:hidden">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className={`block px-2 py-2.5 text-xs font-medium uppercase tracking-[0.2em] ${isActive(l.href) ? "text-gold" : "text-neutral-300"}`}
            >
              {l.label}
            </Link>
          ))}
          <form action={signOut} className="mt-2 border-t border-line pt-2">
            <button className="px-2 py-2.5 text-xs uppercase tracking-[0.2em] text-neutral-400">Sign out · {email}</button>
          </form>
        </nav>
      )}
    </header>
  );
}
