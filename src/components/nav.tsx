"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  { href: "/", label: "Home" },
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
    <header className="sticky top-0 z-20 border-b border-line bg-panel/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex shrink-0 items-center gap-3">
          <Image src="/logo.jpg" alt="" width={40} height={40} className="rounded-full" priority />
          <span className="leading-tight">
            <span className="block font-display text-lg font-semibold text-bark">Grand Vista</span>
            <span className="block text-xs text-dust">Events Centre admin</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-1 rounded-full bg-sand-deep/70 p-1 xl:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                isActive(l.href) ? "bg-panel font-medium text-clay shadow-sm" : "text-bark-3 hover:text-bark"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 xl:flex">
          <Link href="/bookings/new" data-magnetic="" className="rounded-full bg-clay px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-clay-dark">
            + Booking
          </Link>
          <form action={signOut}>
            <button className="text-sm text-dust hover:text-clay" title={email}>
              Sign out
            </button>
          </form>
        </div>
        <div className="flex items-center gap-2 xl:hidden">
          <Link href="/bookings/new" className="rounded-full bg-clay px-3.5 py-2 text-sm font-medium text-white">
            + Booking
          </Link>
          <button
            className="rounded-full border border-line-strong bg-panel px-4 py-2 text-sm text-bark-2"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>
      {open && (
        <nav className="grid grid-cols-2 gap-2 border-t border-line px-4 py-3 xl:hidden">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className={`rounded-xl px-3 py-2.5 text-sm ${isActive(l.href) ? "bg-clay/10 font-medium text-clay" : "bg-sand-deep/50 text-bark-2"}`}
            >
              {l.label}
            </Link>
          ))}
          <form action={signOut} className="col-span-2 mt-1">
            <button className="w-full rounded-xl px-3 py-2.5 text-left text-sm text-dust">Sign out ({email})</button>
          </form>
        </nav>
      )}
    </header>
  );
}
