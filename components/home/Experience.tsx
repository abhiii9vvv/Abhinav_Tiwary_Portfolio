import { experience } from "@/content/experience";
import { OrgLogo } from "@/components/OrgLogo";
import { Container, SectionHead } from "@/components/ui";

export function Experience() {
  return (
    <section id="experience" className="py-24 sm:py-32">
      <Container>
        <SectionHead title="Where I've worked" />
        <ol className="mt-14 space-y-16 lg:mt-20 lg:space-y-20">
          {experience.map((e) => (
            <li key={e.org} data-reveal className="role grid gap-x-12 gap-y-5 lg:grid-cols-[1.35fr_1fr]">
              <div className="flex items-center gap-5 self-start sm:gap-7">
                <OrgLogo org={e.org} className="h-14 w-14 sm:h-[4.5rem] sm:w-[4.5rem]" />
                <h3 className={`org text-balance text-[length:min(2.25rem,10vw)] leading-[0.95] sm:text-6xl ${e.current ? "text-accent-ink" : ""}`}>
                  {e.org}
                </h3>
              </div>
              <div className="lg:pt-1">
                <p className="text-xl font-semibold tracking-tight">{e.role}</p>
                <p className="tabular mt-1 text-muted">{e.period}</p>
                <p className="mt-4 max-w-xl text-pretty leading-relaxed">{e.description}</p>
                {e.highlight && <p className="tabular mt-4 font-semibold text-accent-ink">{e.highlight}</p>}
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
