import Image from "next/image";
import { profile } from "@/content/profile";
import { education } from "@/content/achievements";

export function About() {
  return (
    <section id="about" className="grid lg:grid-cols-2">
      {/* The portrait again, printed: navy halftone on the accent color. */}
      <div data-reveal="wipe" className="lg:min-h-[52rem]">
        <div className="wipe relative aspect-[4/5] h-full w-full overflow-hidden bg-accent lg:aspect-auto">
          <Image
            src={profile.halftonePortrait}
            alt={`Halftone print of ${profile.name}`}
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover object-[50%_20%]"
          />
        </div>
      </div>

      <div className="flex flex-col justify-center bg-sunken px-4 py-20 sm:px-8 lg:px-16 lg:py-24 xl:px-24">
        <h2 data-reveal className="wide text-balance text-4xl sm:text-5xl xl:text-6xl">
          I learn by shipping
        </h2>
        <div className="mt-8 max-w-xl space-y-5 text-pretty text-lg leading-relaxed">
          {profile.aboutParagraphs.slice(1).map((p) => (
            <p key={p} data-reveal>
              {p}
            </p>
          ))}
        </div>
        <div data-reveal="wipe" className="mt-12 max-w-xl">
          <div className="wipe relative aspect-[16/9] overflow-hidden">
            <Image
              src={profile.closePhoto}
              alt={`${profile.name} adjusting his glasses outdoors`}
              fill
              sizes="(min-width: 640px) 36rem, 100vw"
              className="object-cover"
            />
          </div>
        </div>
        <div data-reveal className="mt-6 flex max-w-xl gap-5">
          <span className="relative h-16 w-14 shrink-0">
            <Image src="/brand-icons/sharda.png" alt="" fill sizes="64px" className="object-contain" />
          </span>
          <div>
          <h3 className="text-xl font-semibold tracking-tight">{education.institution}</h3>
          <p className="mt-1 text-muted">{education.degree}</p>
          <p className="tabular text-muted">
            {education.period}, {education.location}
          </p>
          </div>
        </div>
      </div>
    </section>
  );
}
