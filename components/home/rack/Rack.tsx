"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { RackUnit } from "./RackScene";
import { ArrowRightIcon } from "@/components/icons/ui";

const RackScene = dynamic(() => import("./RackScene"), {
  ssr: false,
  loading: () => <div className="h-full w-full" />,
});

export type RackProject = { slug: string; name: string; tagline: string; tech: string[]; live?: string };

// Infra units share the rack with the apps: the same box runs the code and the things it depends on.
const infra: RackUnit[] = [
  { key: "api", label: "node-api", kind: "infra" },
  { key: "db", label: "postgres-primary", kind: "infra" },
  { key: "cache", label: "redis-cache", kind: "infra" },
];

/**
 * Hero centrepiece: a 3D server rack where each app unit is a shipped project.
 * Hover (or tap, or use the buttons) to pull a unit out; it cycles on its own
 * until someone interacts.
 */
export function Rack({ projects }: { projects: RackProject[] }) {
  const units: RackUnit[] = [
    ...projects.map((p) => ({ key: p.slug, label: p.slug.replace(/-/g, ""), kind: "app" as const })),
    ...infra,
  ];
  const [active, setActive] = useState(0);
  const [reduced, setReduced] = useState(false);
  const touched = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
  }, []);

  // Auto-cycle through the apps until the visitor takes over (then pause for a while).
  useEffect(() => {
    if (reduced) return;
    const t = setInterval(() => {
      if (Date.now() - touched.current < 6000) return;
      setActive((a) => (a + 1) % projects.length);
    }, 2600);
    return () => clearInterval(t);
  }, [reduced, projects.length]);

  const pick = useCallback((i: number) => {
    touched.current = Date.now();
    setActive(i);
  }, []);
  const onHover = useCallback((i: number | null) => {
    touched.current = Date.now();
    if (i !== null) setActive(i);
  }, []);
  const onSelect = useCallback(
    (i: number) => {
      pick(i);
      document.getElementById(`project-${projects[i].slug}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [pick, projects],
  );

  const p = projects[active];

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <div aria-hidden="true" className="relative h-[380px] sm:h-[460px] lg:-ml-20 lg:h-auto lg:min-h-0 lg:flex-1">
        <RackScene units={units} active={active} reduced={reduced} onHover={onHover} onSelect={onSelect} />
      </div>

      {/* Readout for the pulled unit, plus keyboard and touch controls for the rack. */}
      <div className="relative -mt-6 shrink-0 border-t border-line pt-4 lg:mt-0">
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="group" aria-label="Projects in the rack">
          {projects.map((proj, i) => (
            <button
              key={proj.slug}
              type="button"
              onClick={() => pick(i)}
                            aria-pressed={i === active}
              className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 font-mono text-xs transition-colors ${
                i === active ? "!bg-ink text-bg" : "text-muted hover:bg-ink/[0.06] hover:text-ink"
              }`}
            >
              {String(i + 1).padStart(2, "0")} {proj.name}
            </button>
          ))}
        </div>
        <div aria-live="polite" className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <div className="min-w-0">
            <p className="text-lg font-bold tracking-tight">{p.name}</p>
            <p className="mt-1 line-clamp-2 max-w-md text-sm leading-relaxed text-muted">{p.tagline}.</p>
          </div>
          <div className="flex gap-2">
            <a
              href={`#project-${p.slug}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm font-medium transition-colors hover:border-ink/30"
            >
              Case study
            </a>
            {p.live && (
              <a
                href={p.live}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-sm font-medium text-on-accent"
              >
                Live
                <ArrowRightIcon className="h-3.5 w-3.5 -rotate-45 transition-transform group-hover:rotate-0" />
                <span className="sr-only">: {p.name}</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
