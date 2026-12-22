"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Thin terracotta bar along the top of the window showing how far down the page you are. */
export function ScrollProgress() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-50 h-1">
      <div
        className="h-full origin-left bg-gradient-to-r from-ochre via-clay to-clay-dark"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}

/**
 * Page-wide effects, mounted once in the admin layout:
 * - scroll reveal for every element marked data-reveal
 * - magnetic pull for every element marked data-magnetic
 */
export function MotionEffects() {
  const pathname = usePathname();

  // Scroll reveal. Re-scans after each navigation and whenever new content appears.
  useEffect(() => {
    const root = document.documentElement;
    if (reduceMotion() || !("IntersectionObserver" in window)) return;
    root.classList.add("gv-reveal-ready");

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-revealed");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    const scan = () => {
      document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-revealed)").forEach((el, i) => {
        if (!el.style.getPropertyValue("--reveal-delay")) el.style.setProperty("--reveal-delay", `${(i % 6) * 60}ms`);
        io.observe(el);
      });
    };
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);

  // Magnetic buttons: one listener for the whole page.
  useEffect(() => {
    if (reduceMotion() || !window.matchMedia("(pointer: fine)").matches) return;
    let current: HTMLElement | null = null;
    const STRENGTH = 0.3;
    const RANGE = 24; // px beyond the button's edge where the pull starts

    const release = () => {
      if (current) current.style.transform = "";
      current = null;
    };
    const onMove = (e: PointerEvent) => {
      const els = document.querySelectorAll<HTMLElement>("[data-magnetic]");
      let hit: HTMLElement | null = null;
      for (const el of els) {
        const r = el.getBoundingClientRect();
        if (
          e.clientX > r.left - RANGE &&
          e.clientX < r.right + RANGE &&
          e.clientY > r.top - RANGE &&
          e.clientY < r.bottom + RANGE
        ) {
          hit = el;
          const dx = e.clientX - (r.left + r.width / 2);
          const dy = e.clientY - (r.top + r.height / 2);
          el.style.transform = `translate(${dx * STRENGTH}px, ${dy * STRENGTH}px)`;
          break;
        }
      }
      if (current && current !== hit) current.style.transform = "";
      current = hit;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", release);
    window.addEventListener("scroll", release, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", release);
      window.removeEventListener("scroll", release);
      release();
    };
  }, []);

  return null;
}
