import { profile } from "@/content/profile";
import { CopyEmail } from "@/components/CopyEmail";
import { Container } from "@/components/ui";
import { GithubIcon, LinkedinIcon } from "@/components/icons/social";
import { ArrowRightIcon, FileIcon } from "@/components/icons/ui";

export function Contact() {
  return (
    <section id="contact" className="pb-10 pt-4">
      <Container>
        <div data-reveal className="relative overflow-hidden rounded-[2.5rem] bg-ink px-6 py-16 text-bg sm:px-12 sm:py-24">
          {/* The same orange rim light as the hero rack, so the page ends where it started. */}
          <div
            aria-hidden="true"
            className="absolute -bottom-1/2 left-1/2 h-[36rem] w-[60rem] -translate-x-1/2 rounded-full bg-accent opacity-50 blur-[120px]"
          />

          <div className="relative max-w-3xl">
            {/* Connection prompt: types itself, then the headline lands. */}
            <p aria-hidden="true" className="font-mono text-sm text-bg/60 sm:text-base">
              <span className="text-accent">$ </span>
              <span className="ssh-type inline-block overflow-hidden whitespace-nowrap align-bottom">ssh abhinav@delhi-ncr</span>
              <span className="ssh-ok block text-accent">connected. say hello.</span>
            </p>
            <h2 className="mt-6 text-6xl font-bold leading-[0.95] tracking-[-0.04em] sm:text-8xl">
              <span className="slam">
                <span style={{ "--i": 8 } as React.CSSProperties}>Let&apos;s build</span>
              </span>
              <span className="slam">
                <span style={{ "--i": 9 } as React.CSSProperties}>
                  something<span className="text-accent">.</span>
                </span>
              </span>
            </h2>
            <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-bg/70">
              Hiring for a full-stack, cloud, or Linux role, or have a product that needs building? Email is
              the fastest way to reach me.
            </p>

            <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                href={`mailto:${profile.email}`}
                className="group inline-flex items-center justify-between gap-4 rounded-2xl bg-bg px-5 py-4 text-ink transition-transform hover:-translate-y-0.5 sm:justify-start"
              >
                <span className="text-base font-medium sm:text-lg">{profile.email}</span>
                <ArrowRightIcon className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </a>
              <CopyEmail
                email={profile.email}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-bg/20 px-5 py-4 text-bg/80 transition-colors hover:border-bg/50 hover:text-bg"
              />
            </div>

            <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-bg/70">
              <li>
                <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-bg">
                  <LinkedinIcon className="h-5 w-5" /> LinkedIn
                </a>
              </li>
              <li>
                <a href={profile.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-bg">
                  <GithubIcon className="h-5 w-5" /> GitHub
                </a>
              </li>
              <li>
                <a href={profile.resume} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-bg">
                  <FileIcon className="h-5 w-5" /> Resume (PDF)
                </a>
              </li>
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}
