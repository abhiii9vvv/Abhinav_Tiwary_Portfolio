/**
 * The film is a set of frames rendered in Blender (source in /blender).
 * `h0..h6` are the shots; between shot a and a+1 there are STEPS-1 moves,
 * `t{a}-{k}`, evenly spaced along the camera path.
 * The dusk set is in /film and the daytime set, with the same names, in /film/day.
 */
import type { Theme } from "@/lib/theme";

/** Off until the daytime frames are in public/film/day; the light theme shows dusk meanwhile. */
export const DAY_FILM = false;
export const SHOTS = 7;
export const STEPS = 30;
export const LAST_FRAME = (SHOTS - 1) * STEPS;

export const frameUrl = (i: number, theme: Theme) => {
  const a = Math.floor(i / STEPS);
  const k = i % STEPS;
  const dir = theme === "light" ? "/film/day" : "/film";
  return k === 0 ? `${dir}/h${a}.webp` : `${dir}/t${a}-${String(k).padStart(2, "0")}.webp`;
};

/** Scroll position in shots (0..6) to a frame number, resting on each shot. */
export function frameAt(pos: number) {
  const a = Math.min(Math.floor(pos), SHOTS - 2);
  const f = Math.min(1, Math.max(0, (pos - a - 0.16) / 0.68));
  return (a + f * f * (3 - 2 * f)) * STEPS;
}

/** Shots first, then ever finer steps, so scrubbing works long before the last frame lands. */
export function loadOrder() {
  const seen = new Set<number>();
  for (const gap of [STEPS, 10, 5, 2, 1]) for (let i = 0; i <= LAST_FRAME; i += gap) seen.add(i);
  return Array.from(seen);
}
