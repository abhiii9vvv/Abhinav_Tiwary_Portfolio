import Image from "next/image";
import { profile } from "@/content/profile";
import { CopyEmail } from "@/components/CopyEmail";

const external = { target: "_blank", rel: "noopener noreferrer" };

export function Contact() {
  return (
    <section id="contact" className="relative flex flex-col overflow-hidden bg-dusk text-on-stage lg:min-h-[48rem] lg:justify-center">
      {/* One wide photograph. Its dark left side is where the text sits. */}
      <div className="relative order-last aspect-[4/5] sm:aspect-[3/2] lg:absolute lg:inset-0 lg:aspect-auto">
        <Image
          src={profile.windowPhoto}
          alt={`${profile.name} seen from behind, looking out of a window at dusk`}
          fill
          sizes="(min-width: 640px) 100vw, 190vw"
          className="object-cover object-right lg:object-[100%_12%]"
        />
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-dusk to-transparent lg:hidden" />
      </div>

      <div className="relative px-4 pb-10 pt-20 sm:px-8 lg:max-w-[62vw] lg:px-12 lg:py-28">
        <h2 data-reveal className="wide text-4xl sm:text-5xl lg:text-6xl">
          Get in touch
        </h2>
        <p data-reveal className="mt-6 max-w-xl text-pretty text-lg lg:max-w-[min(36rem,44vw)] leading-relaxed text-on-stage/85 sm:text-xl">
          Questions about a project, an idea to build together, or just a hello. Email is the fastest way to reach me.
        </p>

        <div data-reveal className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-6">
          <a
            href={`mailto:${profile.email}`}
            className="text-[clamp(1.35rem,3.1vw,3.25rem)] font-semibold tracking-tight text-accent"
          >
            <span className="link">{profile.email}</span>
          </a>
          <CopyEmail
            magnetic
            email={profile.email}
            className="inline-flex items-center gap-2 bg-on-stage px-5 py-3 font-semibold text-stage transition-colors hover:bg-accent hover:text-[#0f1c42] active:translate-y-px"
          />
        </div>

        <ul data-reveal className="mt-12 flex flex-wrap gap-x-10 gap-y-4 text-lg font-semibold">
          <li>
            <a href={profile.linkedin} {...external} className="link">
              LinkedIn
            </a>
          </li>
          <li>
            <a href={profile.github} {...external} className="link">
              GitHub
            </a>
          </li>
        </ul>
      </div>

    </section>
  );
}
