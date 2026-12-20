"use client";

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
    <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="font-semibold">
          <span className="text-amber-700">Grand Vista</span> Admin
        </Link>
        <nav className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-md px-3 py-1.5 text-sm ${isActive(l.href) ? "bg-amber-50 font-medium text-amber-800" : "text-stone-600 hover:bg-stone-100"}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          <span className="max-w-40 truncate text-xs text-stone-500">{email}</span>
          <form action={signOut}>
            <button className="text-sm text-stone-600 hover:text-stone-900">Sign out</button>
          </form>
        </div>
        <button
          className="rounded-md border border-stone-300 px-3 py-1.5 text-sm lg:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
        >
          Menu
        </button>
      </div>
      {open && (
        <nav className="border-t border-stone-200 px-4 py-2 lg:hidden">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className={`block rounded-md px-3 py-2 text-sm ${isActive(l.href) ? "bg-amber-50 font-medium text-amber-800" : "text-stone-700"}`}
            >
              {l.label}
            </Link>
          ))}
          <form action={signOut} className="mt-2 border-t border-stone-200 pt-2">
            <button className="px-3 py-2 text-sm text-stone-600">Sign out ({email})</button>
          </form>
        </nav>
      )}
    </header>
  );
}
