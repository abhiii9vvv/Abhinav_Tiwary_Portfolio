"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { filmShots } from "@/content/film";
import { DAY_FILM, LAST_FRAME, STEPS, frameAt, frameUrl, loadOrder } from "@/lib/film-frames";
import { currentTheme, type Theme } from "@/lib/theme";
import { ArrowRightIcon } from "@/components/icons/ui";

export const PLAY_FILM = "play-film";
const LAST = filmShots.length - 1;
const PLAY_MS = 34000;
/** Same query as the side-by-side layout in globals.css. */
const SIDE = "(min-width: 640px) and (min-aspect-ratio: 23/20)";
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * A scroll-driven film. The section is several screens tall with a pinned
 * stage inside; scroll position is the playhead. The frames were path-traced
 * in Blender and are drawn to a canvas. Without JavaScript the captions become an ordinary list.
 */
export function Film() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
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
    const g = cv.getContext("2d")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const side = window.matchMedia(SIDE);
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    // Day frames for the light theme, dusk frames for the dark one.
    const sets: Record<Theme, (HTMLImageElement | undefined)[]> = { light: [], dark: [] };
    const pick = (): Theme => (DAY_FILM ? currentTheme() : "dark");
    let theme = pick();
    let disposed = false;
    let raf = 0;
    let last = 0;
    let pos = -1;
    let drawn = "";
    let index = 0;
    let px = 0;
    let py = 0;
    let mx = 0;
    let my = 0;

    const nearest = (i: number) => {
      const frames = sets[theme];
      for (let d = 0; d <= LAST_FRAME; d++) {
        if (frames[i - d]) return frames[i - d];
        if (frames[i + d]) return frames[i + d];
      }
    };

    // Beside the captions the frame covers the stage. On upright screens it fills
    // the upper part, cropped around the building, with the captions underneath.
    const draw = (img: HTMLImageElement, zoom: number) => {
      const w = cv.width;
      const h = side.matches ? cv.height : cv.height * 0.66;
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom;
      const iw = img.naturalWidth * scale;
      const ih = img.naturalHeight * scale;
      const centre = side.matches ? 0.5 : 0.65;
      const x = Math.min(0, Math.max(w - iw, w / 2 - iw * centre)) - mx * (iw - w) * 0.25;
      g.drawImage(img, Math.min(0, Math.max(w - iw, x)), (h - ih) * (0.5 + my * 0.5), iw, ih);
    };

    const resize = () => {
      const r = Math.min(window.devicePixelRatio, 2);
      cv.width = Math.round(el.clientWidth * r);
      cv.height = Math.round(el.clientHeight * r);
      drawn = "";
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      px = (e.clientX / window.innerWidth) * 2 - 1;
      py = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      const r = root.getBoundingClientRect();
      const p = clamp((parseFloat(getComputedStyle(el).top) - r.top) / (r.height - el.offsetHeight), 0, 1);
      const goal = p * LAST;
      const at = clamp(Math.round(goal), 0, LAST);
      if (at !== index) {
        index = at;
        setShot(at);
      }
      const still = reduced.matches;
      if (still) pos = at;
      else pos = pos < 0 ? goal : pos + (goal - pos) * (1 - Math.exp(-9 * dt));
      mx += ((still ? 0 : px) - mx) * (1 - Math.exp(-4 * dt));
      my += ((still ? 0 : py) - my) * (1 - Math.exp(-4 * dt));

      const img = nearest(Math.round(frameAt(pos)));
      if (!img) return;
      const key = `${img.src}|${mx.toFixed(3)}|${my.toFixed(3)}`;
      if (key === drawn) return;
      drawn = key;
      if (!side.matches) g.clearRect(0, 0, cv.width, cv.height);
      draw(img, still ? 1 : 1.035);
    };
    const vis = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      if (!entry.isIntersecting) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    });
    vis.observe(el);

    // Six at a time, coarse to fine. Reduced motion and data saver get the shots only.
    // Only the current theme's frames load; switching starts on the other set.
    const order = loadOrder().filter((i) => !(saveData || reduced.matches) || i % STEPS === 0);
    const queues: Record<Theme, number[]> = { light: [...order], dark: [...order] };
    let failed = 0;
    let busy = 0;
    let begun = false;
    const next = (): void => {
      if (disposed || busy >= 6) return;
      const t = theme;
      const i = queues[t].shift();
      if (i === undefined) return;
      busy++;
      const img = new Image();
      img.src = frameUrl(i, t);
      img
        .decode()
        .then(() => {
          if (disposed) return;
          sets[t][i] = img;
          drawn = "";
          setStatus("ready");
        })
        .catch(() => {
          if (++failed > 6 && !sets.light.some(Boolean) && !sets.dark.some(Boolean)) setStatus("off");
        })
        .finally(() => {
          busy--;
          next();
        });
    };
    const fill = () => {
      for (let k = 0; k < 6; k++) next();
    };
    const onTheme = () => {
      const t = pick();
      if (t === theme) return;
      theme = t;
      drawn = "";
      const here = queues[t].indexOf(index * STEPS);
      if (here > 0) queues[t].unshift(...queues[t].splice(here, 1));
      if (begun) fill();
    };
    window.addEventListener("themechange", onTheme);
    scheme.addEventListener("change", onTheme);
    const begin = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        begin.disconnect();
        begun = true;
        fill();
      },
      { rootMargin: "1200px 0px" },
    );
    begin.observe(el);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      vis.disconnect();
      begin.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("themechange", onTheme);
      scheme.removeEventListener("change", onTheme);
    };
  }, []);

  return (
    <section
      ref={section}
      id="film"
      tabIndex={-1}
      aria-label="LifeHerba, part by part"
      data-status={status}
      data-day={DAY_FILM}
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
                    Floor {s.floor}, {s.label === "API" ? "API" : s.label.toLowerCase()}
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
                    All projects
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
