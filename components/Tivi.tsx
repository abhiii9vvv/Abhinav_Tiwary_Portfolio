"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { TiviScene } from "@/lib/tivi-scene";
import { TIVI_GREETING, TIVI_QA, type TiviLink } from "@/content/tivi";

/**
 * Tivi, a small 3D guide that floats along the page edges as you scroll.
 * Each home section gives it a path (a to b as the section passes) and a short
 * tip. It follows the cursor with its head, leans into its own flight on a
 * soft spring, and opens an "Ask Tivi" panel of set questions when clicked.
 * three.js loads only after the page is idle, so it never slows the hero.
 */

type Stop = { a: [number, number]; b: [number, number]; line: string };

// Viewport fractions for Tivi's centre. Edges only, so it rarely covers text.
const STOPS: Record<string, Stop> = {
  top: { a: [0.88, 0.5], b: [0.9, 0.62], line: "Hi, I'm Tivi! Click me if you have a question about Abhinav." },
  film: { a: [0.93, 0.86], b: [0.93, 0.86], line: "Five floors, one booking. Drag to look around." },
  work: { a: [0.93, 0.32], b: [0.93, 0.7], line: "Projects he built and shipped. Each one is live." },
  stack: { a: [0.08, 0.64], b: [0.08, 0.8], line: "Every layer, from the interface down to the Linux box." },
  experience: { a: [0.93, 0.34], b: [0.93, 0.7], line: "Where he's worked, Paytm TechOps included." },
  recognition: { a: [0.07, 0.38], b: [0.07, 0.7], line: "Hackathon wins and certificates." },
  about: { a: [0.93, 0.32], b: [0.93, 0.66], line: "The person behind the commits." },
  contact: { a: [0.86, 0.4], b: [0.84, 0.56], line: "Say hello! Or ask me how to reach him." },
};

const PAGE_LINES: Record<string, string> = {
  "/work": "Every project here runs somewhere real.",
  "/experience": "Where Abhinav has worked, and what he did there.",
  "/skills": "The tools he reaches for, layer by layer.",
  "/achievements": "Hackathons, awards, and the proof.",
  "/certifications": "Certificates, with links to verify them.",
  "/education": "Where the fundamentals came from.",
  "/about": "A bit more about Abhinav.",
  "/contact": "Email is the fastest way to reach him.",
};

type Msg = { from: "tivi" | "you"; text: string; links?: TiviLink[] };

const STORE = "tivi";
const TIP_MS = 5000;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function Tivi() {
  const pathname = usePathname();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const [tip, setTip] = useState("");
  const [tipOn, setTipOn] = useState(false);
  const [side, setSide] = useState<"left" | "right">("left");
  const [open, setOpen] = useState(false);
  const [log, setLog] = useState<Msg[]>([{ from: "tivi", text: TIVI_GREETING }]);
  const [asked, setAsked] = useState<string[]>([]);
  const [typing, setTyping] = useState(false);
  const [copied, setCopied] = useState(false);

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const logEnd = useRef<HTMLDivElement>(null);
  const botBtn = useRef<HTMLButtonElement>(null);
  const sceneRef = useRef<TiviScene | null>(null);
  const timers = useRef<number[]>([]);
  const tipTimer = useRef(0);
  const talkUntil = useRef(0);
  const openRef = useRef(open);
  openRef.current = open;
  const path = useRef(pathname);
  path.current = pathname;

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const say = useCallback((text: string) => {
    setTip(text);
    setTipOn(true);
    talkUntil.current = performance.now() + 1400;
    window.clearTimeout(tipTimer.current);
    tipTimer.current = window.setTimeout(() => setTipOn(false), TIP_MS);
  }, []);

  // Remembered on/off, and a window event so the command palette can toggle it.
  useEffect(() => {
    let on = true;
    try {
      on = localStorage.getItem(STORE) !== "off";
    } catch {}
    setEnabled(on);
    const toggle = () =>
      setEnabled((v) => {
        const next = !v;
        try {
          localStorage.setItem(STORE, next ? "on" : "off");
        } catch {}
        return next;
      });
    window.addEventListener("tivi-toggle", toggle);
    return () => {
      window.removeEventListener("tivi-toggle", toggle);
      timers.current.forEach((id) => window.clearTimeout(id));
      window.clearTimeout(tipTimer.current);
    };
  }, []);

  // Close the panel when the route changes.
  useEffect(() => setOpen(false), [pathname]);

  // The panel stays mounted for its transition; inert while closed.
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    el.inert = !open;
    if (open) {
      setTipOn(false);
      el.querySelector<HTMLButtonElement>("[data-chip]")?.focus({ preventScroll: true });
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          setOpen(false);
          botBtn.current?.focus();
        }
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }
  }, [open, enabled]);

  useEffect(() => {
    logEnd.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [log, typing]);

  useEffect(() => {
    if (!enabled) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let disposed = false;
    let raf = 0;
    let lastSection = "";

    // A soft spring for Tivi's centre, in px.
    let x = window.innerWidth * 0.92;
    let y = window.innerHeight + 120; // starts below the fold and floats in
    let vx = 0;
    let vy = 0;
    let pointerX = -1;
    let pointerY = -1;
    let lastScroll = window.scrollY;
    let scrollV = 0;
    let last = performance.now();
    let currentSide: "left" | "right" = "left";

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointerX = e.clientX;
      pointerY = e.clientY;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    const target = (vw: number, vh: number, size: number): [number, number] => {
      const half = size / 2;

      // Panel open: perch on its top edge.
      if (openRef.current && panel.current) {
        const r = panel.current.getBoundingClientRect();
        return [r.right - half - 4, r.top - size * 0.36];
      }

      const mid = vh * 0.5;
      const list = Array.from(document.querySelectorAll<HTMLElement>("#main-content section[id]")).filter(
        (s) => STOPS[s.id],
      );
      let stop: Stop | null = null;
      let p = 0;
      let id = "";
      for (const s of list) {
        const r = s.getBoundingClientRect();
        if (r.top <= mid && r.bottom > mid) {
          stop = STOPS[s.id];
          id = s.id;
          p = clamp((mid - r.top) / r.height, 0, 1);
          break;
        }
      }

      const here = path.current;
      if (id && `${here}#${id}` !== lastSection) {
        lastSection = `${here}#${id}`;
        say(stop!.line);
      } else if (!id && list.length === 0 && lastSection !== here) {
        lastSection = here;
        const l = PAGE_LINES[here];
        if (l) say(l);
      }

      let fx: number;
      let fy: number;
      if (vw < 768) {
        // Phones: tucked into the bottom-right corner, bobbing with the scroll.
        fx = 0.86;
        fy = 0.84 + Math.sin((window.scrollY / vh) * Math.PI) * 0.03;
      } else if (stop) {
        const e = p * p * (3 - 2 * p);
        fx = stop.a[0] + (stop.b[0] - stop.a[0]) * e;
        fy = stop.a[1] + (stop.b[1] - stop.a[1]) * e;
      } else {
        // Inner pages and the footer: down the right edge with the scroll.
        const doc = document.documentElement;
        const prog = window.scrollY / Math.max(1, doc.scrollHeight - vh);
        fx = 0.93;
        fy = 0.38 + prog * 0.32;
      }
      return [clamp(fx * vw, half + 8, vw - half - 8), clamp(fy * vh, 72 + half, vh - half - 8)];
    };

    const start = async () => {
      const { createTiviScene } = await import("@/lib/tivi-scene");
      if (disposed || !canvas.current) return;
      try {
        sceneRef.current = createTiviScene(canvas.current, still);
      } catch {
        return; // no WebGL: stay hidden
      }
      setReady(true);

      const frame = (now: number) => {
        const dt = Math.min((now - last) / 1000, 1 / 30);
        last = now;
        const el = wrap.current;
        if (!el || dt <= 0) {
          raf = requestAnimationFrame(frame);
          return;
        }
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const size = el.offsetWidth;

        const sy = window.scrollY;
        const instant = (sy - lastScroll) / dt;
        lastScroll = sy;
        scrollV += (instant - scrollV) * (1 - Math.exp(-6 * dt));

        const goal = target(vw, vh, size);
        const tx = goal[0];
        let ty = goal[1];
        if (!openRef.current) ty += clamp(scrollV * 0.035, -40, 40); // trails the scroll a touch

        if (still) {
          x = tx;
          y = ty;
          vx = vy = 0;
        } else {
          // Slightly under-damped: it glides in and settles with a tiny float.
          const k = 34;
          const c = 2 * Math.sqrt(k) * 0.82;
          vx += (k * (tx - x) - c * vx) * dt;
          vy += (k * (ty - y) - c * vy) * dt;
          x += vx * dt;
          y += vy * dt;
        }
        el.style.transform = `translate3d(${(x - size / 2).toFixed(2)}px, ${(y - size / 2).toFixed(2)}px, 0)`;

        // Which side the tip bubble opens to, with a dead zone so it doesn't flicker.
        const s = x > vw * 0.55 ? "left" : x < vw * 0.45 ? "right" : currentSide;
        if (s !== currentSide) {
          currentSide = s;
          setSide(s);
        }

        const lookX = pointerX < 0 ? (vw / 2 - x) / vw : (pointerX - x) / (vw * 0.35);
        const lookY = pointerY < 0 ? 0.1 : (pointerY - y) / (vh * 0.45);
        sceneRef.current?.tick(dt, {
          lookX,
          lookY,
          moveX: vx,
          moveY: vy,
          scroll: scrollV,
          talking: now < talkUntil.current,
        });
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };

    const ric = typeof window.requestIdleCallback === "function";
    const idle = ric ? window.requestIdleCallback(() => start(), { timeout: 2500 }) : window.setTimeout(start, 1200);

    return () => {
      disposed = true;
      if (ric) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      sceneRef.current?.dispose();
      sceneRef.current = null;
      setReady(false);
    };
  }, [enabled, say]);

  if (!enabled) return null;

  const toggleOpen = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      sceneRef.current?.wave();
      talkUntil.current = performance.now() + 900;
    }
  };

  const ask = (id: string) => {
    const qa = TIVI_QA.find((q) => q.id === id);
    if (!qa || typing) return;
    setAsked((a) => (a.includes(id) ? a : [...a, id]));
    setLog((l) => [...l, { from: "you", text: qa.q }]);
    setTyping(true);
    sceneRef.current?.hop();
    later(() => {
      setTyping(false);
      setLog((l) => [...l, { from: "tivi", text: qa.a, links: qa.links }]);
      talkUntil.current = performance.now() + Math.min(2600, 600 + qa.a.length * 18);
    }, 700);
  };

  const copy = (text: string) => {
    navigator.clipboard?.writeText(text).then(
      () => {
        setCopied(true);
        later(() => setCopied(false), 1800);
      },
      () => {},
    );
  };

  const hide = () => {
    try {
      localStorage.setItem(STORE, "off");
    } catch {}
    setOpen(false);
    setEnabled(false);
  };

  const remaining = TIVI_QA.filter((q) => !asked.includes(q.id));
  const chips = remaining.length ? remaining : TIVI_QA;

  return (
    <>
      <div
        ref={wrap}
        data-ready={ready}
        className="tivi no-print pointer-events-none fixed left-0 top-0 z-[45] h-28 w-28 md:h-44 md:w-44"
      >
        <div className="tivi-body h-full w-full">
          <canvas ref={canvas} aria-hidden="true" className="h-full w-full" />
          <button
            ref={botBtn}
            type="button"
            onClick={toggleOpen}
            data-cursor={open ? "Close" : "Ask me"}
            aria-expanded={open}
            aria-controls="tivi-panel"
            aria-label={open ? "Close Ask Tivi" : "Ask Tivi, the guide bot, about Abhinav"}
            className="pointer-events-auto absolute inset-x-[22%] bottom-[18%] top-[8%] rounded-full"
          />
          {!open && (
            <button
              type="button"
              onClick={hide}
              aria-label="Hide Tivi"
              title="Hide Tivi (bring it back from the command palette)"
              className="tivi-close pointer-events-auto absolute right-[10%] top-[6%] grid h-6 w-6 place-items-center rounded-full bg-ink text-sm leading-none text-bg"
            >
              ×
            </button>
          )}
        </div>
        <p
          aria-hidden="true"
          data-on={tipOn && ready && !open}
          data-side={side}
          className="tivi-tip pointer-events-none absolute top-[8%] w-max max-w-[min(16rem,62vw)] rounded-2xl border border-line bg-surface px-4 py-3 text-sm font-medium leading-snug text-ink shadow-lift"
        >
          {tip}
        </p>
      </div>

      <div
        ref={panel}
        id="tivi-panel"
        role="dialog"
        aria-label="Ask Tivi about Abhinav"
        data-open={open}
        className="tivi-panel no-print fixed bottom-4 right-4 z-[44] flex max-h-[min(36rem,calc(100dvh-12rem))] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-line bg-surface text-ink shadow-lift"
      >
        <div className="flex items-center gap-3 border-b border-line px-5 pb-3 pt-4">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inset-0 animate-ping rounded-full bg-accent/60" />
            <span className="relative h-2.5 w-2.5 rounded-full bg-accent" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold leading-tight">Ask Tivi</p>
            <p className="text-xs text-muted">Quick answers about Abhinav</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              botBtn.current?.focus();
            }}
            aria-label="Close"
            className="grid h-8 w-8 place-items-center rounded-full text-lg text-muted transition-colors hover:bg-sunken hover:text-ink"
          >
            ×
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4" aria-live="polite">
          {log.map((m, i) => (
            <div key={i} className={`tivi-msg flex ${m.from === "you" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  m.from === "you"
                    ? "rounded-br-md bg-accent font-medium text-[#0f1c42]"
                    : "rounded-bl-md bg-sunken text-ink"
                }`}
              >
                {m.text}
                {m.links && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {m.links.map((l) =>
                      "copy" in l ? (
                        <button
                          key={l.label}
                          type="button"
                          onClick={() => copy(l.copy)}
                          className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold transition-colors hover:border-accent"
                        >
                          {copied ? "Copied!" : l.label}
                        </button>
                      ) : l.href.startsWith("http") ? (
                        <a
                          key={l.label}
                          href={l.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold transition-colors hover:border-accent"
                        >
                          {l.label} ↗
                        </a>
                      ) : (
                        <Link
                          key={l.label}
                          href={l.href}
                          className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold transition-colors hover:border-accent"
                        >
                          {l.label} →
                        </Link>
                      ),
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
          {typing && (
            <div className="tivi-msg flex justify-start" aria-label="Tivi is typing">
              <div className="flex gap-1 rounded-2xl rounded-bl-md bg-sunken px-4 py-3.5">
                <span className="tivi-dot" />
                <span className="tivi-dot [animation-delay:150ms]" />
                <span className="tivi-dot [animation-delay:300ms]" />
              </div>
            </div>
          )}
          <div ref={logEnd} />
        </div>

        <div className="border-t border-line bg-bg/60 px-4 pb-4 pt-3">
          <p className="mb-2 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-muted">
            {remaining.length ? "Ask me" : "Ask again"}
          </p>
          <div className="flex max-h-36 flex-wrap gap-2 overflow-y-auto">
            {chips.map((q) => (
              <button
                key={q.id}
                type="button"
                data-chip
                disabled={typing}
                onClick={() => ask(q.id)}
                className="rounded-full border border-line bg-surface px-3 py-1.5 text-left text-[0.8rem] font-medium leading-tight transition-[border-color,background-color,transform] hover:border-accent hover:bg-accent/10 active:scale-[0.97] disabled:opacity-50"
              >
                {q.q}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
