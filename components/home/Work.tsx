import Image from "next/image";
import { featuredProjects, moreProjects, strongProjects, totalRepoCount, type Project } from "@/content/projects";
import { profile } from "@/content/profile";
import { TechList } from "@/components/TechList";
import { Container, SectionHead } from "@/components/ui";
import { ArrowRightIcon, PlusIcon } from "@/components/icons/ui";

/**
 * Each project gets a plate in its own brand color with current screenshots of
 * the live site laid on it. The layouts differ so no two neighbours repeat.
 */
type Plate = { slug: string; color: string; span: string; layout: "pair" | "desktop" | "phone"; tech: string[]; logo: string };

const plates: Plate[] = [
  { slug: "lifeherba", color: "#12572f", span: "lg:col-span-12", layout: "pair", tech: ["React", "Node.js", "Redis", "AWS"], logo: "lifeherba.webp" },
  { slug: "artha-social", color: "#ffd400", span: "lg:col-span-7", layout: "desktop", tech: ["Next.js", "TypeScript", "MongoDB"], logo: "arthasocial.svg" },
  { slug: "skycodehub", color: "#4b4ee6", span: "lg:col-span-5 lg:mt-40", layout: "phone", tech: ["React", "Vite", "Tailwind CSS"], logo: "skycodehub.svg" },
  { slug: "the-arambha", color: "#b98a2c", span: "lg:col-span-5", layout: "phone", tech: ["Next.js", "JavaScript"], logo: "thearambha.webp" },
  { slug: "campussetu", color: "#0f5f58", span: "lg:col-span-7 lg:mt-40", layout: "desktop", tech: ["Next.js", "Node.js", "Docker", "AWS"], logo: "campussetu.svg" },
];

function Shot({ src, alt, ratio, sizes, className = "" }: { src: string; alt: string; ratio: string; sizes: string; className?: string }) {
  return (
    <div className={`shadow-lift relative overflow-hidden ${className}`} style={{ aspectRatio: ratio }}>
      <Image src={src} alt={alt} fill sizes={sizes} className="object-cover object-top" />
    </div>
  );
}

function PlateArt({ project: p, plate }: { project: Project; plate: Plate }) {
  const desktop = { src: p.screenshot!, alt: `${p.name} home page on desktop`, ratio: "16 / 10" };
  const phone = { src: p.mobileScreenshot!, alt: `${p.name} home page on a phone`, ratio: "390 / 844" };

  if (plate.layout === "pair") {
    return (
      <div className="relative aspect-[4/5] sm:aspect-[16/10] lg:aspect-[2/1]">
        <div className="drift absolute left-[6%] top-[8%] w-[120%] sm:left-[7%] sm:top-[11%] sm:w-[74%]" style={{ "--drift": "3%" } as React.CSSProperties}>
          <Shot {...desktop} sizes="(min-width: 1024px) 70vw, 120vw" />
        </div>
        <div className="drift absolute bottom-[-6%] right-[8%] w-[44%] sm:right-[6%] sm:w-[21%]" style={{ "--drift": "9%" } as React.CSSProperties}>
          <Shot {...phone} sizes="(min-width: 640px) 21vw, 44vw" />
        </div>
      </div>
    );
  }
  if (plate.layout === "desktop") {
    return (
      <div className="relative aspect-[4/3] lg:aspect-[7/6]">
        <div className="drift absolute left-[9%] top-[14%] w-[118%]" style={{ "--drift": "4%" } as React.CSSProperties}>
          <Shot {...desktop} sizes="(min-width: 1024px) 65vw, 118vw" />
        </div>
      </div>
    );
  }
  return (
    <div className="relative aspect-[4/5]">
      <div className="drift absolute left-[22%] top-[11%] w-[56%]">
        <Shot {...phone} sizes="(min-width: 1024px) 22vw, 56vw" />
      </div>
    </div>
  );
}

function ProjectPlate({ plate, index }: { plate: Plate; index: number }) {
  const p = featuredProjects.find((x) => x.slug === plate.slug)!;
  const lead = index === 0;
  return (
    <li id={`project-${p.slug}`} className={plate.span}>
      <article>
        <a
          href={p.live}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Visit ${p.name}`}
          data-reveal="wipe"
          data-cursor="Visit site ↗"
          className="group block overflow-hidden"
        >
          <div className="wipe overflow-hidden" style={{ background: plate.color }}>
            <div className="transition-transform duration-700 ease-out group-hover:scale-[1.025]">
              <PlateArt project={p} plate={plate} />
            </div>
          </div>
        </a>
        <div className={`mt-6 ${lead ? "grid gap-4 lg:grid-cols-[1fr_1fr] lg:gap-12" : ""}`}>
          {/* Names are one long word, so they scale with this row: (row - logo - gap) / width in em. */}
          <div className="flex items-center gap-4 [container-type:inline-size] sm:gap-5">
            <span className={`relative shrink-0 ${lead ? "h-16 w-16 lg:h-24 lg:w-24" : "h-12 w-12 lg:h-16 lg:w-16"}`}>
              <Image src={`/brand-icons/${plate.logo}`} alt="" fill sizes="96px" className="object-contain" />
            </span>
            <h3 className={`poster uppercase ${lead ? "sm:leading-none" : "lg:leading-none"} ${lead ? "text-[length:min(3.75rem,calc((100cqi-5.25rem)/4.75))] sm:text-[length:min(4.5rem,calc((100cqi-5.25rem)/4.75))] lg:text-[length:min(8rem,calc((100cqi-7.25rem)/4.75))]" : "text-[length:min(3rem,calc((100cqi-4.25rem)/6.3))] lg:text-[length:min(4.5rem,calc((100cqi-5.25rem)/6.3))]"}`}>{p.name}</h3>
          </div>
          <div className={lead ? "lg:pt-2" : "mt-4"}>
            <p className="max-w-lg text-pretty text-lg leading-snug">{p.summary}</p>
            <TechList items={plate.tech} className="mt-5" />
            <p className="mt-5 flex flex-wrap gap-x-8 gap-y-3 font-semibold">
              <a href={p.live} target="_blank" rel="noopener noreferrer" className="link">
                Visit site<span className="sr-only"> for {p.name}</span>
              </a>
              {p.app && (
                <a href={p.app} target="_blank" rel="noopener noreferrer" className="link">
                  Open the app<span className="sr-only"> for {p.name}</span>
                </a>
              )}
            </p>
          </div>
        </div>
      </article>
    </li>
  );
}

export function Work() {
  return (
    <section id="work" className="py-24 sm:py-32">
      <Container>
        <SectionHead title="Live sites and products" />

        <ol className="mt-12 grid gap-x-10 gap-y-20 lg:mt-16 lg:grid-cols-12 lg:gap-y-28">
          {plates.map((plate, i) => (
            <ProjectPlate key={plate.slug} plate={plate} index={i} />
          ))}
        </ol>

        <div className="mt-28 bg-sunken px-5 py-10 sm:px-10 sm:py-14">
          <h3 data-reveal className="wide text-3xl sm:text-4xl">
            Smaller builds
          </h3>
          <ul className="mt-10 grid gap-x-16 gap-y-10 md:grid-cols-2">
            {strongProjects.map((p) => (
              <li key={p.slug} data-reveal>
                <a href={p.github} target="_blank" rel="noopener noreferrer" className="group block">
                  <span className="flex items-baseline justify-between gap-4 text-2xl font-semibold tracking-tight transition-colors group-hover:text-accent-ink">
                    {p.name}
                    <ArrowRightIcon className="h-5 w-5 shrink-0 -rotate-45 transition-transform duration-300 group-hover:rotate-0" />
                  </span>
                  <span className="mt-2 block max-w-lg text-pretty leading-relaxed text-muted">{p.description}</span>
                </a>
              </li>
            ))}
          </ul>

          <details className="group/archive mt-12">
            <summary className="inline-flex cursor-pointer list-none items-center gap-3 font-semibold [&::-webkit-details-marker]:hidden">
              <PlusIcon className="h-5 w-5 transition-transform group-open/archive:rotate-45" />
              Show {moreProjects.length} more from GitHub
            </summary>
            <ul className="mt-8 grid gap-x-16 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              {moreProjects.map((p) => (
                <li key={p.slug}>
                  <a href={p.github} target="_blank" rel="noopener noreferrer" className="group block">
                    <span className="font-semibold transition-colors group-hover:text-accent-ink">{p.name}</span>
                    <span className="block text-muted">{p.tagline}</span>
                  </a>
                </li>
              ))}
            </ul>
            <a href={profile.github} target="_blank" rel="noopener noreferrer" className="mt-8 inline-block font-semibold">
              <span className="link">All {totalRepoCount} public repos</span>
            </a>
          </details>
        </div>
      </Container>
    </section>
  );
}
