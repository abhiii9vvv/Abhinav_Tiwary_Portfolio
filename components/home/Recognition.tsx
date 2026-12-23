import Image from "next/image";
import { certifications, community } from "@/content/achievements";
import { BrandIcon } from "@/components/BrandIcon";
import { Container, SectionHead } from "@/components/ui";

function Tile({ brand, src }: { brand?: string; src?: string }) {
  return (
    <span aria-hidden="true" className="relative block h-12 w-12 shrink-0">
      {brand && <BrandIcon name={brand} className="h-full w-full" />}
      {src && <Image src={src} alt="" fill sizes="48px" className="object-contain" />}
    </span>
  );
}

const issuerMark: Record<string, { brand?: string; src?: string }> = {
  "Google Cloud Career Launchpad": { brand: "Google Cloud" },
  "NPTEL, IIT Kharagpur (SWAYAM)": { src: "/brand-icons/nptel.png" },
  "JPMorgan Chase": { brand: "JPMorgan Chase" },
  "MERN Stack Bootcamp": { brand: "MongoDB" },
};

export function Recognition() {
  return (
    <section id="recognition" className="py-24 sm:py-32">
      <Container>
        <SectionHead title="Awards and certificates" />

        <div className="mt-14 grid gap-5 lg:grid-cols-12 lg:grid-rows-[auto_auto]">
          <article data-reveal style={{ "--spot": "#ffffff" } as React.CSSProperties} className="spot flex flex-col justify-between gap-16 bg-accent p-6 text-[#0f1c42] sm:p-10 lg:col-span-7 lg:row-span-2">
            <p className="poster text-[clamp(5.5rem,17vw,17rem)] uppercase">
              2nd
              <span className="block text-[0.46em] leading-[0.95]">Runner-up</span>
            </p>
            <div className="flex max-w-lg gap-5">
              <Tile src="/brand-icons/sharda.png" />
              <div>
              <h3 className="text-xl font-semibold tracking-tight">Smart India Hackathon 2025, internal round</h3>
              <p className="mt-2 text-pretty leading-relaxed">
                At Sharda University, with InternSetu, an internship discovery platform for Indian students.
              </p>
              </div>
            </div>
          </article>

          <article data-reveal className="spot bg-ink p-6 text-bg sm:p-10 lg:col-span-5">
            <Tile brand="AWS" />
            <p className="poster mt-6 text-7xl uppercase sm:text-8xl">First to finish</p>
            <h3 className="mt-8 text-xl font-semibold tracking-tight">{community.event}</h3>
            <p className="mt-2 text-pretty leading-relaxed text-bg/75">
              Hands-on Agentic AI workshop, recognized from the stage by AWS Solutions Architect Vishnu Vashist.
            </p>
          </article>

          <article data-reveal className="spot grid gap-8 bg-sunken p-6 sm:grid-cols-2 sm:p-10 lg:col-span-5">
            <div>
              <Tile brand="LeetCode" />
              <p data-count="250" data-suffix="+" className="poster tabular mt-5 text-7xl lg:text-[clamp(2.25rem,3.7vw,4.5rem)]">250+</p>
              <p className="mt-3 leading-snug text-muted">LeetCode problems solved</p>
            </div>
            <div>
              <Tile brand="GitHub" />
              <p data-count="1000" data-suffix="+" className="poster tabular mt-5 text-7xl lg:text-[clamp(2.25rem,3.7vw,4.5rem)]">1,000+</p>
              <p className="mt-3 leading-snug text-muted">GitHub contributions</p>
            </div>
          </article>
        </div>

        <ul data-reveal className="mt-14 grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {certifications.map((c) => (
            <li key={c.name} className="flex gap-4">
              <Tile {...issuerMark[c.issuer]} />
              <div>
              <h3 className="text-pretty text-lg font-semibold leading-snug tracking-tight">{c.name}</h3>
              <p className="mt-1 text-muted">{c.issuer}</p>
              {c.date && <p className="tabular text-muted">{c.date}</p>}
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
