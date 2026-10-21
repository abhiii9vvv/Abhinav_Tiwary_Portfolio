import Image from "next/image";
import { featuredProjects, moreProjects, strongProjects, totalRepoCount, type Project } from "@/content/projects";
import { profile } from "@/content/profile";
import { BrandIcon, hasBrand } from "@/components/BrandIcon";
import { BrowserFrame, Container, SectionHead } from "@/components/ui";
import { GithubIcon } from "@/components/icons/social";
import { ArrowRightIcon, CheckIcon, PlusIcon } from "@/components/icons/ui";

const projectLogos: Record<string, string> = {
  lifeherba: "/brand-icons/lifeherba.png",
  skycodehub: "/brand-icons/skycodehub.svg",
  campussetu: "/brand-icons/campussetu.png",
  "artha-social": "/brand-icons/arthasocial.svg",
  "the-arambha": "/brand-icons/thearambha.png",
};

const statusLabel: Record<NonNullable<Project["status"]>, string> = {
  Building: "Live, in active development",
  Internship: "Rebuilt end to end during my internship",
  Flagship: "SaaS platform, in development",
  Current: "Live product",
  Client: "Client work, in production",
  Professional: "Professional work",
  Engineering: "Desktop app",
};

// Where each tool sits in the stack, so every project reads as a slice through it.
const layerOf: Record<string, string> = {
  React: "ui",
  "Next.js": "ui",
  Vite: "ui",
  "Tailwind CSS": "ui",
  "Framer Motion": "ui",
  JavaScript: "ui",
  TypeScript: "lang",
  "Node.js": "api",
  MongoDB: "data",
  PostgreSQL: "data",
  Redis: "data",
  Cloudinary: "data",
  Docker: "cloud",
  AWS: "cloud",
};
const layerOrder = ["ui", "api", "data", "cloud", "lang"];

function TechList({ tech, className = "" }: { tech: string[]; className?: string }) {
  const groups = layerOrder
    .map((layer) => ({ layer, items: tech.filter((t) => (layerOf[t] ?? "ui") === layer) }))
    .filter((g) => g.items.length > 0);
  return (
    <dl className={`divide-y divide-line overflow-hidden rounded-xl border border-line bg-bg ${className}`}>
      {groups.map((g) => (
        <div key={g.layer} className="grid grid-cols-[3.5rem_1fr] items-center gap-3 px-3 py-2">
          <dt className="font-mono text-xs text-accent-ink">{g.layer}</dt>
          <dd className="flex flex-wrap gap-x-3 gap-y-1 text-[13px]">
            {g.items.map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5">
                {hasBrand(t) && <BrandIcon name={t} className="h-3.5 w-3.5" />}
                {t}
              </span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ProjectLinks({ project }: { project: Project }) {
  return (
    <div className="flex flex-wrap gap-2">
      {project.live && (
        <a
          href={project.live}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-bg transition-transform hover:-translate-y-px"
        >
          Visit site
          <ArrowRightIcon className="h-3.5 w-3.5 -rotate-45 transition-transform group-hover:rotate-0" />
          <span className="sr-only">for {project.name}</span>
        </a>
      )}
      {project.app && (
        <a
          href={project.app}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-1.5 rounded-lg border border-line px-3.5 py-2 text-sm transition-colors hover:border-ink/30"
        >
          Open web app
          <ArrowRightIcon className="h-3.5 w-3.5 -rotate-45 transition-transform group-hover:rotate-0" />
          <span className="sr-only">for {project.name}</span>
        </a>
      )}
      {project.github && (
        <a
          href={project.github}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3.5 py-2 text-sm transition-colors hover:border-ink/30"
        >
          <GithubIcon className="h-4 w-4" />
          Code
          <span className="sr-only">for {project.name}</span>
        </a>
      )}
    </div>
  );
}

function Logo({ slug, name }: { slug: string; name: string }) {
  const src = projectLogos[slug];
  if (!src) {
    return (
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink text-sm font-bold text-bg">
        {name.slice(0, 2)}
      </span>
    );
  }
  return (
    <span className="relative h-10 w-10 overflow-hidden rounded-xl border border-line bg-white">
      <Image src={src} alt="" fill sizes="40px" className="object-contain p-1.5" />
    </span>
  );
}

// Faceplate readout: short state for the unit's status LEDs.
const unitState: Record<NonNullable<Project["status"]>, { text: string; live: boolean }> = {
  Building: { text: "live, building", live: true },
  Internship: { text: "shipped", live: true },
  Flagship: { text: "in development", live: false },
  Current: { text: "live", live: true },
  Client: { text: "in production", live: true },
  Professional: { text: "in production", live: true },
  Engineering: { text: "desktop", live: false },
};

/** A 1U faceplate: rails, unit number, hostname, and status LEDs. */
function Faceplate({ project, index }: { project: Project; index: number }) {
  const state = unitState[project.status ?? "Flagship"];
  const host = (project.live ?? project.github ?? "").replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  return (
    <div className="flex h-11 items-center gap-3 border-b border-black/40 bg-[#1b1a18] px-3 font-mono text-xs text-[#a49f98] sm:gap-4">
      <span aria-hidden="true" className="h-6 w-1.5 rounded-sm bg-[#3a3633]" />
      <span className="text-[#ff8a5c]">{String(index + 1).padStart(2, "0")}</span>
      <span className="text-[#f3f1ee]">{project.slug.replace(/-/g, "")}</span>
      {host && <span className="hidden truncate md:inline">{host}</span>}
      <span className="ml-auto whitespace-nowrap">{state.text}</span>
      <span aria-hidden="true" className="flex gap-1.5">
        <span className={`h-2 w-2 rounded-[2px] ${state.live ? "led-blink bg-[#e95420]" : "bg-[#e95420]/40"}`} />
        <span className={`h-2 w-2 rounded-[2px] ${state.live ? "bg-[#4ade80]" : "bg-[#4ade80]/30"}`} />
      </span>
      <span aria-hidden="true" className="h-6 w-1.5 rounded-sm bg-[#3a3633]" />
    </div>
  );
}

export function Work() {
  return (
    <section id="work" className="py-24 sm:py-32">
      <Container>
        <SectionHead
          index="02"
          path="~/work"
          layer="ui · api · data · cloud"
          title="Shipped, front to back"
          intro="The wellness platform I'm building now, a site I rebuilt end to end during my internship, a multi-tenant SaaS, and client work running in production."
        />

        {/* The rack: on desktop each unit sticks a faceplate lower than the last, so they stack up as you scroll. */}
        <ol className="mt-14 space-y-6 lg:space-y-0">
          {featuredProjects.map((p, i) => (
            <li
              key={p.slug}
              id={`project-${p.slug}`}
              className="journey lg:sticky lg:pb-8"
              style={{ top: `calc(5rem + ${i * 2.75}rem)` }}
            >
              <article
                className="group overflow-hidden rounded-2xl border border-line bg-surface shadow-lift"
              >
                <Faceplate project={p} index={i} />
                <div className="grid lg:h-[min(33rem,calc(100dvh-18rem))] lg:grid-cols-[1.2fr_1fr]">
                  <div className="relative overflow-hidden bg-sunken px-5 pt-5 sm:px-8 sm:pt-8">
                    <BrowserFrame
                      src={p.screenshot!}
                      alt={`${p.name} screenshot`}
                      url={p.live ?? p.github}
                      priority={i === 0}
                      className="w-full rounded-b-none border-b-0 transition-transform duration-700 ease-out lg:group-hover:-translate-y-3"
                      sizes="(min-width: 1024px) 55vw, 100vw"
                    />
                  </div>
                  <div className="flex min-h-0 flex-col p-6 sm:p-8">
                    <div className="flex items-center gap-3">
                      <Logo slug={p.slug} name={p.name} />
                      <div>
                        <h3 className="text-2xl font-bold tracking-tight">{p.name}</h3>
                        {p.status && <p className="text-sm text-accent-ink">{statusLabel[p.status]}</p>}
                      </div>
                    </div>
                    <p className="mt-4 line-clamp-3 text-pretty leading-relaxed text-muted">{p.tagline}.</p>
                    {p.highlights && (
                      <ul className="mt-4 space-y-2 lg:hidden [@media(min-width:1280px)_and_(min-height:960px)]:block">
                        {p.highlights.slice(0, 2).map((h) => (
                          <li key={h} className="flex gap-2.5 text-sm leading-snug text-muted">
                            <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent-ink" />
                            {h}
                          </li>
                        ))}
                      </ul>
                    )}
                    <TechList tech={p.tech} className="mt-5" />
                    <div className="mt-6 lg:mt-auto lg:pt-6">
                      <ProjectLinks project={p} />
                    </div>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ol>

        {/* Smaller builds */}
        <div className="mt-20">
          <h3 data-reveal className="text-2xl font-bold tracking-tight">More things I&apos;ve built</h3>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {strongProjects.map((p, i) => (
              <a
                key={p.slug}
                href={p.github}
                target="_blank"
                rel="noopener noreferrer"
                data-reveal
                style={{ "--reveal-delay": `${i * 60}ms` } as React.CSSProperties}
                className="group flex flex-col rounded-2xl border border-line bg-surface p-5 transition-[transform,border-color] duration-300 hover:-translate-y-1 hover:border-accent/50"
              >
                <div className="flex items-start justify-between gap-3">
                  <h4 className="font-bold leading-snug tracking-tight">{p.name}</h4>
                  <GithubIcon className="h-4 w-4 shrink-0 text-muted transition-colors group-hover:text-ink" />
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted">{p.description}</p>
                <p className="mt-auto pt-4 text-xs text-muted">{p.tech.join(" / ")}</p>
              </a>
            ))}
          </div>

          <details className="group/archive mt-4 rounded-2xl border border-line bg-surface">
            <summary className="flex cursor-pointer list-none items-center gap-3 p-5 [&::-webkit-details-marker]:hidden">
              <PlusIcon className="h-4 w-4 text-muted transition-transform group-open/archive:rotate-45" />
              <span className="font-medium">Open the archive</span>
              <span className="text-sm text-muted">
                {moreProjects.length} smaller projects, picked from {totalRepoCount} public repos
              </span>
            </summary>
            <ul className="grid gap-x-8 border-t border-line p-5 sm:grid-cols-2 lg:grid-cols-3">
              {moreProjects.map((p) => (
                <li key={p.slug}>
                  <a
                    href={p.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col rounded-xl px-3 py-3 transition-colors hover:bg-ink/[0.04]"
                  >
                    <span className="flex items-center justify-between gap-2 font-medium">
                      {p.name}
                      <ArrowRightIcon className="h-3.5 w-3.5 -rotate-45 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                    </span>
                    <span className="text-sm text-muted">{p.tagline}</span>
                  </a>
                </li>
              ))}
              <li className="sm:col-span-2 lg:col-span-3">
                <a
                  href={profile.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-accent-ink hover:underline"
                >
                  Everything else on GitHub
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>
          </details>
        </div>
      </Container>
    </section>
  );
}
