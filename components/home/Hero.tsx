import Link from "next/link";
import { profile } from "@/content/profile";
import { featuredProjects } from "@/content/projects";
import { Container } from "@/components/ui";
import { ArrowRightIcon, FileIcon } from "@/components/icons/ui";
import { Words } from "@/components/Kinetic";
import { Rack } from "@/components/home/rack/Rack";

export function Hero() {
  const projects = featuredProjects.map(({ slug, name, tagline, tech, live }) => ({ slug, name, tagline, tech, live }));

  return (
    <section id="top" className="relative flex overflow-hidden lg:flex-1">
      {/* Warm glow behind the rack, the only light source on the page. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 top-1/2 h-[70vh] w-[70vh] -translate-y-1/2 rounded-full bg-accent/20 blur-[120px]"
      />
      <Container className="relative grid items-center gap-6 pb-12 pt-10 sm:pt-14 lg:grid-cols-[1fr_1.05fr] lg:gap-12 lg:pb-8 lg:pt-6">
        <div className="lg:pb-6">
          <h1>
            <span
              className="block animate-rise font-mono text-sm text-muted sm:text-base"
              style={{ animationDelay: "40ms" }}
            >
              {profile.name}, {profile.role}
            </span>
            <span className="mt-5 block text-balance text-[2.75rem] font-bold leading-[1.02] tracking-[-0.04em] sm:text-6xl lg:text-[clamp(2.75rem,4.5vw,4.25rem)]">
              <Words text="I build full-stack apps and" from={0} />{" "}
              <span className="text-accent-ink">
                <Words text="keep them running." from={5} />
              </span>
            </span>
          </h1>

          <p
            className="mt-6 max-w-lg animate-rise text-pretty text-lg leading-relaxed text-muted sm:text-xl"
            style={{ animationDelay: "160ms" }}
          >
            React and Node.js on the front, AWS and Linux underneath. Most recently a {profile.recent.role} at{" "}
            {profile.recent.org}.
          </p>

          <div
            className="mt-8 grid animate-rise grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center"
            style={{ animationDelay: "240ms" }}
          >
            <Link
              href="/work"
              className="group inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3.5 font-medium text-bg transition-transform hover:-translate-y-0.5 active:translate-y-0"
            >
              See my work
              <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a
              href={profile.resume}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface px-5 py-3.5 font-medium transition-colors hover:border-ink/30"
            >
              <FileIcon className="h-4 w-4 text-muted" />
              Resume
            </a>
          </div>
        </div>

        <div className="min-w-0 animate-rise lg:h-[clamp(540px,calc(100dvh-10rem),720px)]" style={{ animationDelay: "200ms" }}>
          <Rack projects={projects} />
        </div>
      </Container>
    </section>
  );
}
