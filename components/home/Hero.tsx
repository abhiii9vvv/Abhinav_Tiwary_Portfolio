import Image from "next/image";
import Link from "next/link";
import { profile } from "@/content/profile";
import { ArrowRightIcon } from "@/components/icons/ui";

// The word rises as one piece: splitting it into inline-block letters would
// switch off the font's kerning (W-A, A-V, R-Y open up visibly in Redound).
function Letters({ text, from }: { text: string; from: number }) {
  return (
    <span aria-hidden="true" className="inline-block overflow-hidden pb-[0.02em]">
      <span className="hero-letter" style={{ "--i": from } as React.CSSProperties}>
        {text}
      </span>
    </span>
  );
}

/**
 * A poster in three layers: backdrop, name, cut-out portrait. The name is set
 * behind the head, so the photograph and the type share one space.
 */
export function Hero() {
  const last = profile.name.replace(`${profile.firstName} `, "");

  return (
    <section
      id="top"
      className="stage relative flex flex-col overflow-hidden text-on-stage lg:block lg:h-[calc(100dvh-4rem)] lg:max-h-[min(1000px,58vw)] lg:min-h-[560px]"
    >
      <h1
        aria-label={profile.name}
        className="poster flex flex-col px-4 pt-6 whitespace-nowrap text-[21.5vw] uppercase text-accent sm:px-8 lg:absolute lg:inset-x-0 lg:top-[8%] lg:flex-row lg:justify-between lg:pl-[2.2vw] lg:pr-[6.5vw] lg:pt-0 lg:text-[min(10.4vw,28dvh)]"
      >
        <span className="hero-first block">
          <Letters text={profile.firstName} from={0} />
        </span>
        <span className="hero-last block">
          <Letters text={last} from={7} />
        </span>
      </h1>

      <div className="hero-hold pointer-events-none relative -mt-[7vw] lg:absolute lg:inset-x-0 lg:bottom-0 lg:top-[3%] lg:mt-0">
        <div className="hero-portrait relative mx-auto aspect-[10/9] w-[86%] sm:w-[70%] lg:aspect-[750/961] lg:absolute lg:-bottom-[13%] lg:left-1/2 lg:h-[113%] lg:w-auto lg:-translate-x-[53%]">
          <Image
            src={profile.heroPortrait}
            alt={`${profile.name} in a black leather jacket and glasses, looking to the left`}
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 86vw"
            className="object-cover object-top"
          />
        </div>
      </div>

      <div className="relative bg-stage px-4 pb-7 pt-5 sm:px-8 lg:absolute lg:bottom-[7%] lg:left-0 lg:w-[25vw] 2xl:w-[27vw] lg:max-w-[26rem] lg:bg-transparent lg:p-0 lg:pl-[2.2vw]">
        <p className="animate-rise text-2xl font-semibold leading-tight tracking-tight [animation-delay:600ms] xl:text-[1.75rem]">
          {profile.role}
        </p>
        <p className="mt-3 animate-rise text-pretty text-base leading-relaxed text-on-stage/80 [animation-delay:680ms] xl:text-lg">
          I build web products, then run them on Linux and AWS. Right now I lead development at LifeHerba.
        </p>
      </div>

      <div className="relative flex gap-6 bg-stage px-4 pb-12 sm:px-8 lg:absolute lg:bottom-[7%] lg:right-0 lg:flex-col lg:items-end lg:gap-5 lg:bg-transparent lg:p-0 lg:pr-[2.2vw]">
        <Link
          href="/work"
          data-magnetic
          data-press
          className="group inline-flex animate-rise items-center gap-3 bg-accent px-6 py-4 font-semibold text-[#0f1c42] transition-colors [animation-delay:760ms] hover:bg-on-stage active:translate-y-px"
        >
          See my work
          <ArrowRightIcon className="h-5 w-5 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </section>
  );
}
