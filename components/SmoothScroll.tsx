"use client";

import { useEffect } from "react";
import Lenis from "lenis";

/**
 * Inertial page scroll, so the 3D hero and the section depth transitions move
 * as one continuous camera move instead of in wheel-notch jumps. Off for
 * reduced-motion visitors, and touch keeps the native feel.
 */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({
      lerp: 0.09,
      wheelMultiplier: 0.9,
      autoRaf: true,
      anchors: { offset: -80 },
    });
    return () => lenis.destroy();
  }, []);
  return null;
}
