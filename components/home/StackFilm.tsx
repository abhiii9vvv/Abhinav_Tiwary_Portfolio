"use client";

import { useEffect, useRef } from "react";

/**
 * The stack coming apart, driven by scroll. Finds the enclosing [data-film]
 * section, maps its scroll progress to the film's time, and marks each
 * [data-at] layer as lit once its slab has lifted away. Runs only while the
 * section is on screen; under reduced motion the poster stays and every layer
 * is lit by default.
 */
export function StackFilm({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    const section = video?.closest<HTMLElement>("[data-film]");
    const track = section?.querySelector<HTMLElement>(".film-scroll");
    if (!video || !section || !track || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const layers = Array.from(section.querySelectorAll<HTMLElement>("[data-at]"));
    section.dataset.film = "on";
    let raf = 0;
    let shown = 0;

    const tick = () => {
      const { top, height } = track.getBoundingClientRect();
      const header = document.querySelector("header")?.clientHeight ?? 0;
      const target = Math.min(1, Math.max(0, (header - top) / (height - window.innerHeight + header)));
      shown += (target - shown) * 0.16;
      if (Math.abs(target - shown) < 0.001) shown = target;
      // The last stretch of scroll holds on the open stack so it can be read.
      const p = Math.min(1, shown / 0.85);
      if (video.readyState >= 1 && !video.seeking) {
        const t = p * (video.duration - 0.05);
        if (Math.abs(video.currentTime - t) > 0.02) video.currentTime = t;
      }
      for (const el of layers) el.toggleAttribute("data-lit", p >= Number(el.dataset.at));
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        cancelAnimationFrame(raf);
        if (!e.isIntersecting) return;
        if (video.preload !== "auto") {
          video.preload = "auto";
          video.load();
        }
        raf = requestAnimationFrame(tick);
      },
      { rootMargin: "60% 0px" },
    );
    io.observe(section);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      section.dataset.film = "";
    };
  }, []);

  return (
    <video
      ref={ref}
      src="/film/stack.mp4"
      poster="/film/stack-open.webp"
      muted
      playsInline
      preload="none"
      width={720}
      height={720}
      aria-label="Five stacked slabs of glass, orange metal, ceramic, finned aluminium and iron lift apart one by one"
      className={className}
    />
  );
}
