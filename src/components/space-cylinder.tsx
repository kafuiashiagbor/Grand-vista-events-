"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

export type CylinderSpace = {
  id: string;
  name: string;
  photo: string | null;
  price: string;
  bookedToday: boolean;
  note: string;
};

/**
 * A 3D cylinder of the bookable spaces. Rotate it with the arrows, the dots,
 * a swipe/drag, or the keyboard; tap a side card to bring it to the front.
 * Turns by itself every few seconds unless the pointer is over it, it has
 * focus, or the device asks for reduced motion.
 */
export function SpaceCylinder({ spaces }: { spaces: CylinderSpace[] }) {
  const n = spaces.length;
  // With only a few spaces the cylinder would be a sharp pentagon, so each
  // space appears more than once round the ring (at least 8 slots).
  const copies = n > 0 ? Math.max(1, Math.ceil(8 / n)) : 1;
  const slots = Array.from({ length: n * copies }, (_, i) => ({ space: spaces[i % n], slot: i }));
  const total = slots.length;
  const [index, setIndex] = useState(0); // unbounded, so the ring always turns the short way
  const [cardWidth, setCardWidth] = useState(240);
  const [paused, setPaused] = useState(false);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);

  const activeSlot = ((index % total) + total) % total;
  const active = activeSlot % n; // which space is at the front
  const step = 360 / total;
  // Radius that makes the cards meet edge to edge, plus a little air.
  const radius = Math.round(cardWidth / 2 / Math.tan(Math.PI / total)) + 24;

  const go = useCallback((delta: number) => setIndex((i) => i + delta), []);
  /** Turn the short way to the nearest slot showing space `target`. */
  const goTo = (target: number) => {
    let best = 0;
    for (let c = 0; c < copies; c++) {
      let delta = target + c * n - activeSlot;
      if (delta > total / 2) delta -= total;
      if (delta < -total / 2) delta += total;
      if (c === 0 || Math.abs(delta) < Math.abs(best)) best = delta;
    }
    go(best);
  };

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const set = () => setCardWidth(mq.matches ? 240 : 170);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);

  useEffect(() => {
    if (paused || n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => go(1), 4000);
    return () => clearInterval(t);
  }, [paused, n, go]);

  if (n === 0) return null;

  return (
    <div
      className="gv-cylinder relative select-none outline-none"
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label="Spaces you can book"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, moved: false };
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const dx = e.clientX - drag.current.x;
        if (Math.abs(dx) > 50) {
          go(dx < 0 ? 1 : -1);
          drag.current = { x: e.clientX, moved: true };
        }
      }}
      onPointerUp={() => {
        setTimeout(() => (drag.current = null), 0);
      }}
      onPointerCancel={() => (drag.current = null)}
    >
      <div className="relative mx-auto h-[330px] sm:h-[380px]" style={{ width: cardWidth }}>
        <div
          className="gv-cylinder-ring absolute inset-0"
          style={{ transform: `translateZ(${-radius}px) rotateX(-4deg) rotateY(${-index * step}deg)` }}
        >
          {slots.map(({ space: s, slot: i }) => {
            // How far round the cylinder this card is from the front (0 = front).
            let off = Math.abs(i - activeSlot);
            off = Math.min(off, total - off);
            const front = off === 0;
            return (
              <div
                key={i}
                className="gv-cylinder-item absolute inset-0"
                style={{
                  transform: `rotateY(${i * step}deg) translateZ(${radius}px)`,
                  opacity: front ? 1 : off === 1 ? 0.8 : off === 2 ? 0.45 : 0,
                  filter: front ? "none" : "saturate(0.6)",
                }}
                aria-hidden={!front}
              >
                <div
                  className={`flex h-full flex-col overflow-hidden rounded-t-[120px] rounded-b-3xl border bg-panel p-2 shadow-lg ${
                    front ? "border-clay/60" : "border-line"
                  }`}
                  onClick={() => {
                    if (!front && !drag.current?.moved) go(i - activeSlot > total / 2 ? i - activeSlot - total : i - activeSlot < -total / 2 ? i - activeSlot + total : i - activeSlot);
                  }}
                >
                  <div className="relative flex-1 overflow-hidden rounded-t-[112px] rounded-b-2xl bg-gradient-to-br from-ochre/40 via-sand-deep to-clay/30">
                    {s.photo ? (
                      <Image src={s.photo} alt={s.name} fill sizes="240px" className="object-cover" draggable={false} />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center font-display text-5xl text-bark-3/50">
                        {s.name.charAt(0)}
                      </span>
                    )}
                    <span
                      className={`absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium backdrop-blur ${
                        s.bookedToday ? "bg-clay/90 text-white" : "bg-moss/90 text-white"
                      }`}
                    >
                      {s.bookedToday ? "Booked today" : "Free today"}
                    </span>
                  </div>
                  <div className="px-2 pb-1 pt-3 text-center">
                    <p className="font-display text-xl font-semibold text-bark">{s.name}</p>
                    <p className="text-xs text-dust">{s.price}</p>
                    {front ? (
                      <Link
                        href={`/bookings/new?space=${s.id}`}
                        data-magnetic=""
                        className="mt-2 inline-block rounded-full bg-clay px-4 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-clay-dark"
                      >
                        Book now
                      </Link>
                    ) : (
                      <p className="mt-2 h-8 text-xs leading-8 text-dust">{s.note}</p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-10 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Previous space"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-line-strong bg-panel text-bark-2 hover:border-clay hover:text-clay"
        >
          ←
        </button>
        <div className="flex gap-2">
          {spaces.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Show ${s.name}`}
              aria-current={i === active}
              onClick={() => goTo(i)}
              className={`h-2.5 rounded-full transition-all ${i === active ? "w-6 bg-clay" : "w-2.5 bg-line-strong hover:bg-dust"}`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Next space"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-line-strong bg-panel text-bark-2 hover:border-clay hover:text-clay"
        >
          →
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {spaces[active].name}, {spaces[active].price}
      </p>
    </div>
  );
}
