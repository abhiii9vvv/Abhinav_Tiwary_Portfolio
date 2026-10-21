import { experience } from "@/content/experience";
import { OrgLogo } from "@/components/OrgLogo";
import { Container, SectionHead } from "@/components/ui";

/** Stable 7-char "commit hash" per role, so the log reads like real history. */
function shortHash(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0).toString(16).padStart(8, "0").slice(0, 7);
}

export function Experience() {
  return (
    <section id="experience" className="border-t border-line bg-surface py-24 sm:py-32">
      <Container>
        <SectionHead
          index="03"
          path="~/experience"
          layer="git log --oneline main"
          title="Where I've worked"
          intro="Every role, newest first, the way I'd read any repo: what shipped, where, and what changed because of it."
        />

        <div className="journey mt-14">
        <ol data-reveal className="relative">
          {/* The branch: fills orange as you scroll down through the history. */}
          <span aria-hidden="true" className="absolute bottom-8 left-[0.6875rem] top-3 w-0.5 bg-line">
            <span className="exp-fill absolute inset-0 origin-top bg-accent" />
          </span>

          {experience.map((e, i) => {
            const hash = shortHash(e.org + e.role);
            return (
              <li
                key={e.org}
                data-reveal
                style={{ "--reveal-delay": `${i * 70}ms` } as React.CSSProperties}
                className="group relative grid grid-cols-[1.5rem_1fr] gap-x-5 pb-14 last:pb-0 sm:gap-x-8 lg:grid-cols-[1.5rem_13rem_1fr]"
              >
                {/* Commit node */}
                <span aria-hidden="true" className="relative mt-1.5 flex h-6 w-6 items-center justify-center">
                  {e.current && <span className="absolute inset-0 animate-ping rounded-full bg-accent/30" />}
                  <span
                    className={`relative h-3.5 w-3.5 rounded-full border-2 ${
                      e.current ? "border-accent bg-accent" : "border-ink/40 bg-surface group-hover:border-accent"
                    } transition-colors`}
                  />
                </span>

                {/* Commit meta */}
                <div className="col-start-2 font-mono text-[13px] leading-6 lg:col-start-auto">
                  <p>
                    <span className="text-accent-ink">{hash}</span>
                    {e.current ? (
                      <span className="ml-2 text-muted">
                        (<span className="text-ok">HEAD</span> → main)
                      </span>
                    ) : (
                      <span className="ml-2 text-muted">(tag: {e.org.split(" ")[0].toLowerCase()})</span>
                    )}
                  </p>
                  <p className="text-muted">{e.period.replace(/–/g, "-")}</p>
                </div>

                {/* Commit message and body */}
                <div className="col-start-2 mt-3 min-w-0 lg:col-start-auto lg:mt-0">
                  <h3 className="text-pretty text-xl font-bold tracking-tight sm:text-2xl">
                    <span className="mr-2 font-mono text-base font-medium text-muted">{e.current ? "feat:" : "ship:"}</span>
                    {e.role}
                  </h3>
                  <p className="mt-2 flex items-center gap-2.5">
                    <OrgLogo org={e.org} className="h-7 w-7 !rounded-lg" />
                    <span className="font-medium">{e.org}</span>
                  </p>
                  <p className="mt-3 max-w-2xl text-pretty leading-relaxed text-muted">{e.description}</p>
                  {e.highlight && (
                    <p className="mt-4 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-line bg-bg px-3 py-2 font-mono text-[13px]">
                      <span className="text-ok">+</span>
                      {e.highlight}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        </div>
      </Container>
    </section>
  );
}
