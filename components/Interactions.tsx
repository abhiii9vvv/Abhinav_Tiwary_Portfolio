"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Page-wide pointer effects, wired once by delegation:
 *  - [data-magnetic]  leans toward the cursor and springs back
 *  - .spot            gets --mx / --my so its glow follows the cursor
 *  - [data-cursor]    shows a label chip that trails the cursor
 *  - [data-count]     counts up from zero the first time it is on screen
 *  - a soft light glides after the cursor across the page
 *  - #top (the hero) parts its layers with the cursor
 * The light and the hero ease in one rAF loop (not CSS transitions, which
 * restart on every pointer event and stutter); the system cursor is kept.
 * Fine pointers only for everything but the count-ups; nothing runs under
 * reduced motion.
 */
export function Interactions() {
  const chip = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cleanups: (() => void)[] = [];

    // Count-ups.
    const counter = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          counter.unobserve(entry.target);
          const el = entry.target as HTMLElement;
          const target = Number(el.dataset.count);
          const suffix = el.dataset.suffix ?? "";
          const start = performance.now();
          const step = (now: number) => {
            const t = Math.min(1, (now - start) / 1400);
            const v = Math.round(target * (1 - Math.pow(1 - t, 4)));
            el.textContent = v.toLocaleString("en-US") + suffix;
            if (t < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }
      },
      { threshold: 0.6 },
    );
    document.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
      el.textContent = "0" + (el.dataset.suffix ?? "");
      counter.observe(el);
    });
    cleanups.push(() => counter.disconnect());

    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      return () => cleanups.forEach((c) => c());
    }

    let magnet: HTMLElement | null = null;
    let cursorTarget: HTMLElement | null = null;
    let cx = 0;
    let cy = 0;
    let x = 0;
    let y = 0;
    let raf = 0;

    // One loop eases the light and the hero toward the pointer, then sleeps.
    let px = -1000;
    let py = -1000;
    let gx = px;
    let gy = py;
    let hx = 0; // hero target, -1..1
    let hy = 0;
    let ex = 0; // hero eased
    let ey = 0;
    let hero: HTMLElement | null = null;
    let easeRaf = 0;
    const ease = () => {
      gx += (px - gx) * 0.14;
      gy += (py - gy) * 0.14;
      ex += (hx - ex) * 0.08;
      ey += (hy - ey) * 0.08;
      if (glow.current) glow.current.style.translate = `${gx}px ${gy}px`;
      if (hero) {
        hero.style.setProperty("--px", ex.toFixed(4));
        hero.style.setProperty("--py", ey.toFixed(4));
      }
      const moving = Math.abs(px - gx) + Math.abs(py - gy) > 0.3 || Math.abs(hx - ex) + Math.abs(hy - ey) > 0.001;
      easeRaf = moving ? requestAnimationFrame(ease) : 0;
    };
    const wake = () => {
      if (!easeRaf) easeRaf = requestAnimationFrame(ease);
    };

    const follow = () => {
      x += (cx - x) * 0.2;
      y += (cy - y) * 0.2;
      if (chip.current) chip.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      raf = Math.abs(cx - x) + Math.abs(cy - y) > 0.3 ? requestAnimationFrame(follow) : 0;
    };

    const onMove = (e: PointerEvent) => {
      const el = e.target as Element;

      const spot = el.closest<HTMLElement>(".spot");
      if (spot) {
        const r = spot.getBoundingClientRect();
        spot.style.setProperty("--mx", `${e.clientX - r.left}px`);
        spot.style.setProperty("--my", `${e.clientY - r.top}px`);
      }

      const m = el.closest<HTMLElement>("[data-magnetic]");
      if (magnet && magnet !== m) magnet.style.translate = "";
      magnet = m;
      if (m) {
        const r = m.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.28;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.38;
        m.style.translate = `${dx}px ${dy}px`;
      }

      const c = el.closest<HTMLElement>("[data-cursor]");
      if (c !== cursorTarget) {
        cursorTarget = c;
        if (chip.current) {
          if (c) chip.current.firstElementChild!.textContent = c.dataset.cursor!;
          chip.current.dataset.on = c ? "true" : "false";
        }
        if (c) {
          x = e.clientX;
          y = e.clientY;
        }
      }
      cx = e.clientX;
      cy = e.clientY;
      if (c && !raf) raf = requestAnimationFrame(follow);

      if (px < -999) {
        gx = e.clientX;
        gy = e.clientY;
      }
      px = e.clientX;
      py = e.clientY;
      if (glow.current) glow.current.dataset.on = "true";

      const h = el.closest<HTMLElement>("#top");
      if (h) {
        hero = h;
        const r = h.getBoundingClientRect();
        hx = ((e.clientX - r.left) / r.width) * 2 - 1;
        hy = ((e.clientY - r.top) / r.height) * 2 - 1;
      } else {
        hx = 0;
        hy = 0;
      }
      wake();
    };
    const onLeave = () => {
      if (magnet) magnet.style.translate = "";
      magnet = null;
      if (glow.current) glow.current.dataset.on = "false";
      hx = 0;
      hy = 0;
      wake();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    cleanups.push(() => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(easeRaf);
    });
    return () => cleanups.forEach((c) => c());
  }, [pathname]);

  return (
    <>
      <div ref={chip} aria-hidden="true" data-on="false" className="cursor-chip">
        <span />
      </div>
      <div ref={glow} aria-hidden="true" data-on="false" className="cursor-glow" />
    </>
  );
}
