import Image from "next/image";
import { profile } from "@/content/profile";
import { community, education } from "@/content/achievements";
import { Container, SectionLabel } from "@/components/ui";
import { Words } from "@/components/Kinetic";

const card = [
  ["handle", profile.alternateNames[0]],
  ["based", profile.location.replace(", India", "")],
  ["role", "full-stack + cloud"],
  ["stance", "ship it, then watch it"],
  ["runs", "Linux"],
];

export function About() {
  return (
    <section id="about" className="py-24 sm:py-32">
      <Container className="grid gap-12 lg:grid-cols-[0.75fr_1.25fr] lg:gap-20">
        <div data-reveal className="relative mx-auto w-full max-w-sm lg:mr-4 lg:max-w-none lg:self-start">
          {/* The operator: cut-out portrait rising out of an orange-lit unit, same light as the hero rack. */}
          <div className="relative overflow-hidden rounded-2xl border border-line bg-[#141312] shadow-lift">
            <div className="relative aspect-[4/5] overflow-hidden">
              <div
                aria-hidden="true"
                className="absolute inset-x-[-20%] bottom-[-35%] h-[90%] rounded-full bg-[#e95420] opacity-80 blur-[70px]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-[0.18]"
                style={{
                  backgroundImage: "repeating-linear-gradient(0deg, rgb(255 255 255 / 0.5) 0 1px, transparent 1px 24px)",
                }}
              />
              <Image
                src={profile.heroPortrait}
                alt={`Portrait of ${profile.name}`}
                fill
                sizes="(min-width: 1024px) 420px, 90vw"
                className="origin-top scale-110 object-cover object-top"
              />
            </div>
            <div className="flex h-11 items-center gap-3 border-t border-black/40 bg-[#1b1a18] px-3 font-mono text-xs text-[#a49f98]">
              <span aria-hidden="true" className="h-6 w-1.5 rounded-sm bg-[#3a3633]" />
              <span className="text-[#ff8a5c]">00</span>
              <span className="text-[#f3f1ee]">operator</span>
              <span className="ml-auto">on call</span>
              <span aria-hidden="true" className="led-blink h-2 w-2 rounded-[2px] bg-[#4ade80]" />
              <span aria-hidden="true" className="h-6 w-1.5 rounded-sm bg-[#3a3633]" />
            </div>
          </div>
          <div className="relative mt-10 rounded-2xl bg-[#181614] p-5 font-mono text-sm leading-relaxed text-[#f3f1ee] shadow-lift">
            <div className="mb-3 flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
              <span className="ml-3 text-xs text-[#8f8a84]">abhinav.md</span>
            </div>
            <dl>
              {card.map(([k, v], i) => (
                <div key={k} className="kv-line flex gap-3" style={{ "--i": i } as React.CSSProperties}>
                  <dt className="w-16 shrink-0 text-[#8f8a84]">{k}:</dt>
                  <dd>
                    {v}
                    {i === card.length - 1 && <span className="kv-caret ml-0.5 inline-block h-3.5 w-2 translate-y-0.5 bg-[#ff8a5c]" />}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div>
          <div data-reveal>
            <SectionLabel index="07" path="~/about" />
            <h2 className="text-balance text-4xl font-bold leading-[1.05] tracking-[-0.03em] sm:text-5xl">
              <Words text="I learn by shipping." onView />
            </h2>
          </div>
          <div className="mt-6 max-w-2xl space-y-4 text-pretty text-lg leading-relaxed text-muted">
            {profile.aboutParagraphs.map((p, i) => (
              <p key={p} data-reveal style={{ "--reveal-delay": `${i * 90}ms` } as React.CSSProperties}>
                {p}
              </p>
            ))}
          </div>

          <dl className="mt-12 grid gap-4 sm:grid-cols-2">
            <div data-reveal className="rounded-2xl border border-line bg-surface p-6">
              <dt className="flex items-center gap-3">
                <span className="relative h-10 w-10 overflow-hidden rounded-xl border border-line bg-white">
                  <Image src="/brand-icons/sharda.png" alt="" fill sizes="40px" className="object-contain p-1" />
                </span>
                <span className="text-xs text-muted">Education</span>
              </dt>
              <dd className="mt-4">
                <p className="font-bold tracking-tight">{education.institution}</p>
                <p className="mt-1 text-sm text-muted">{education.degree}</p>
                <p className="mt-1 text-xs text-muted">
                  {education.period.replace(/–/g, "-")}, {education.location}
                </p>
              </dd>
            </div>
            <div
              data-reveal
              style={{ "--reveal-delay": "80ms" } as React.CSSProperties}
              className="rounded-2xl border border-line bg-surface p-6"
            >
              <dt className="text-xs text-muted">Community</dt>
              <dd className="mt-4">
                <p className="font-bold tracking-tight">{community.event}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{community.description}</p>
              </dd>
            </div>
          </dl>
        </div>
      </Container>
    </section>
  );
}
