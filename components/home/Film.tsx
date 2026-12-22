"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Film as FilmScene } from "@/lib/film-scene";
import { filmShots } from "@/content/film";
import { currentTheme } from "@/lib/theme";
import { ArrowRightIcon } from "@/components/icons/ui";

export const PLAY_FILM = "play-film";
const LAST = filmShots.length - 1;
const PLAY_MS = 34000;
/** Same query as the side-by-side layout in globals.css. */
const SIDE = "(min-width: 640px) and (min-aspect-ratio: 23/20)";
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * A scroll-driven 3D film. The section is several screens tall with a pinned
 * stage inside; scroll position is the playhead. Three.js loads after the page
 * is idle and renders only while the stage is on screen. Without WebGL or
 * JavaScript the captions fall back to an ordinary list.
 */
export function Film() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const film = useRef<FilmScene | null>(null);
  const glide = useRef(0);
  const [shot, setShot] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "off">("loading");
  const [playing, setPlaying] = useState(false);

  const stop = useCallback(() => {
    cancelAnimationFrame(glide.current);
    glide.current = 0;
    setPlaying(false);
  }, []);

  /** Page offset at which a shot is framed. */
  const offsetOf = useCallback((index: number) => {
    const el = section.current!;
    const top = el.getBoundingClientRect().top + window.scrollY;
    return top - parseFloat(getComputedStyle(stage.current!).top) + (el.offsetHeight - stage.current!.offsetHeight) * (index / LAST);
  }, []);

  const moveTo = useCallback(
    (index: number, ms: number, linear = false) => {
      cancelAnimationFrame(glide.current);
      const from = window.scrollY;
      const to = offsetOf(index);
      const go = (y: number) => window.scrollTo({ top: y, behavior: "instant" });
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return go(to);
      const begin = performance.now();
      const step = (now: number) => {
        const t = clamp((now - begin) / ms, 0, 1);
        const e = linear ? t : t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
        go(from + (to - from) * e);
        if (t < 1) glide.current = requestAnimationFrame(step);
        else stop();
      };
      glide.current = requestAnimationFrame(step);
    },
    [offsetOf, stop],
  );

  const play = useCallback(() => {
    const el = section.current!;
    const start = offsetOf(0);
    const span = offsetOf(LAST) - start;
    let done = (window.scrollY - start) / span;
    if (done < 0 || done > 0.97) {
      window.scrollTo({ top: start, behavior: "instant" });
      done = 0;
    }
    el.focus({ preventScroll: true });
    setPlaying(true);
    moveTo(LAST, PLAY_MS * (1 - done), true);
  }, [moveTo, offsetOf]);

  // Any input from the visitor takes the playhead back.
  useEffect(() => {
    const onInput = (e: Event) => {
      if (!glide.current) return;
      if ((e.target as Element | null)?.closest?.("[data-film-control]")) return;
      stop();
    };
    const events = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    events.forEach((n) => window.addEventListener(n, onInput, { passive: true }));
    // Asked for from the command menu, possibly on another page.
    const onPlay = () => play();
    window.addEventListener(PLAY_FILM, onPlay);
    let timer = 0;
    try {
      if (sessionStorage.getItem(PLAY_FILM)) {
        sessionStorage.removeItem(PLAY_FILM);
        timer = window.setTimeout(play, 600);
      }
    } catch {}
    return () => {
      events.forEach((n) => window.removeEventListener(n, onInput));
      window.removeEventListener(PLAY_FILM, onPlay);
      window.clearTimeout(timer);
      cancelAnimationFrame(glide.current);
    };
  }, [play, stop]);

  useEffect(() => {
    const el = stage.current!;
    const root = section.current!;
    const cv = canvas.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const dark = window.matchMedia("(prefers-color-scheme: dark)");
    let disposed = false;
    let teardown = () => {};

    const start = async () => {
      const { createFilm } = await import("@/lib/film-scene");
      const signFont = `${getComputedStyle(document.documentElement).getPropertyValue("--font-display") || "sans-serif"}, sans-serif`;
      await document.fonts.load(`80px ${signFont}`, "ABHINAV TIWARY").catch(() => {});
      if (disposed) return;

      const light = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
      let scene: FilmScene;
      try {
        scene = createFilm(cv, { light, signFont, night: currentTheme() === "dark" });
      } catch {
        setStatus("off");
        return;
      }
      film.current = scene;
      let ratio = Math.min(window.devicePixelRatio, light ? 1.5 : 1.75);
      scene.setPixelRatio(ratio);
      const resize = () => el.clientWidth && scene.resize(el.clientWidth, el.clientHeight, window.matchMedia(SIDE).matches);
      const ro = new ResizeObserver(resize);
      ro.observe(el);
      resize();

      const onTheme = () => scene.setNight(currentTheme() === "dark");
      window.addEventListener("themechange", onTheme);
      dark.addEventListener("change", onTheme);

      // Dragging turns the building; letting go springs it back, except in the last shot.
      let drag: { x: number; y: number; yaw: number; pitch: number; far: boolean } | null = null;
      let yaw = 0;
      let pitch = 0;
      let px = 0;
      let py = 0;
      let index = 0;
      const onDown = (e: PointerEvent) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        drag = { x: e.clientX, y: e.clientY, yaw, pitch, far: false };
      };
      const onMove = (e: PointerEvent) => {
        if (e.pointerType === "mouse") {
          px = (e.clientX / window.innerWidth) * 2 - 1;
          py = (e.clientY / window.innerHeight) * 2 - 1;
        }
        if (!drag) return;
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        if (!drag.far && Math.hypot(dx, dy) > 6) {
          drag.far = true;
          cv.setPointerCapture(e.pointerId);
          cv.dataset.drag = "on";
        }
        if (!drag.far) return;
        yaw = clamp(drag.yaw - dx * 0.005, -0.75, 0.75);
        if (e.pointerType === "mouse") pitch = clamp(drag.pitch + dy * 0.003, -0.15, 0.5);
      };
      const onUp = (e: PointerEvent) => {
        if (drag && !drag.far && e.type === "pointerup" && (index === 0 || index === LAST)) {
          const r = cv.getBoundingClientRect();
          const floor = scene.pick(e.clientX - r.left, e.clientY - r.top);
          if (floor >= 0) moveTo(LAST - 1 - floor, 1600);
        }
        drag = null;
        delete cv.dataset.drag;
      };
      cv.addEventListener("pointerdown", onDown);
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);

      let raf = 0;
      let last = 0;
      let slow = 0;
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        // The first frame's timestamp can predate the observer callback that set `last`.
        const gap = Math.max(0, now - last);
        last = now;
        // Step the resolution down on machines that can't hold about 35 fps.
        if (gap < 250) slow = gap > 28 ? slow + 1 : Math.max(0, slow - 0.5);
        if (slow > 45 && ratio > 0.8) {
          ratio = Math.max(0.8, ratio * 0.8);
          scene.setPixelRatio(ratio);
          resize();
          slow = 0;
        }
        const r = root.getBoundingClientRect();
        const p = clamp((parseFloat(getComputedStyle(el).top) - r.top) / (r.height - el.offsetHeight), 0, 1);
        const at = clamp(Math.round(p * LAST), 0, LAST);
        if (at !== index) {
          index = at;
          setShot(at);
        }
        if (!drag && index !== LAST) {
          yaw *= 0.94;
          pitch *= 0.94;
        }
        const still = reduced.matches;
        scene.setProgress(p, still);
        scene.setLook(yaw + (still ? 0 : px * 0.07), pitch + (still ? 0 : py * 0.03));
        scene.tick(Math.min(gap / 1000, 0.05), still);
      };
      const vis = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(raf);
        if (!entry.isIntersecting) return;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      });
      vis.observe(el);
      setStatus("ready");

      teardown = () => {
        cancelAnimationFrame(raf);
        vis.disconnect();
        ro.disconnect();
        window.removeEventListener("themechange", onTheme);
        dark.removeEventListener("change", onTheme);
        cv.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        scene.dispose();
        film.current = null;
      };
    };

    const ric = typeof window.requestIdleCallback === "function";
    const idle = ric ? window.requestIdleCallback(() => start(), { timeout: 1500 }) : window.setTimeout(start, 400);
    return () => {
      disposed = true;
      if (ric) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      teardown();
    };
  }, [moveTo]);

  return (
    <section
      ref={section}
      id="film"
      tabIndex={-1}
      aria-label="How one booking runs through what I build"
      data-status={status}
      className="film relative outline-none"
    >
      <noscript>
        <style>{`.film{height:auto!important}.film-stage{position:static!important;height:auto!important}.film-shot{position:static!important;opacity:1!important;visibility:visible!important}.film canvas,.film-controls{display:none!important}`}</style>
      </noscript>
      <div ref={stage} className="film-stage">
        <canvas ref={canvas} aria-hidden="true" />
        <div aria-hidden="true" className="film-scrim" />

        <ol className="film-shots">
          {filmShots.map((s, i) => {
            const Title = i === 0 ? "h2" : "h3";
            return (
              <li key={s.id} className="film-shot" data-on={i === shot}>
                {s.floor && (
                  <p className="mb-3 font-semibold text-accent-ink">
                    Floor {s.floor}, {s.label.toLowerCase() === "api" ? "API" : s.label.toLowerCase()}
                  </p>
                )}
                <Title className="wide text-balance text-3xl sm:text-4xl xl:text-5xl">{s.title}</Title>
                <p className="mt-4 max-w-md text-pretty text-base leading-relaxed sm:text-lg">{s.body}</p>
                {i === LAST && (
                  <Link
                    href="/work"
                    data-magnetic
                    data-press
                    className="group pointer-events-auto mt-6 inline-flex items-center gap-3 bg-accent px-6 py-4 font-semibold text-[#0f1c42] transition-colors hover:bg-ink hover:text-bg"
                  >
                    See the projects
                    <ArrowRightIcon className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                  </Link>
                )}
              </li>
            );
          })}
        </ol>

        <div className="film-controls no-print" data-film-control>
          <button type="button" onClick={playing ? stop : play} className="film-play">
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
              {playing ? <path d="M6 4h4v16H6zM14 4h4v16h-4z" /> : <path d="M6 3.5v17l14-8.5z" />}
            </svg>
            {playing ? "Pause" : "Play"}
          </button>
          <a href="#work" className="film-skip">
            Skip to projects
          </a>
        </div>

        <nav aria-label="Floors" className="film-lift no-print" data-film-control>
          {filmShots.map(
            (s, i) =>
              s.floor && (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    stop();
                    moveTo(i, 1400);
                  }}
                  aria-current={i === shot ? "step" : undefined}
                  aria-label={`Floor ${s.floor}, ${s.label}`}
                >
                  <span className="film-lift-name">{s.label}</span>
                  <span className="film-lift-no">{s.floor}</span>
                </button>
              ),
          )}
        </nav>
      </div>
    </section>
  );
}
