export function Container({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <div className={`mx-auto w-full max-w-page px-4 sm:px-8 lg:px-12 ${className}`}>{children}</div>;
}

export function SectionHead({
  title,
  intro,
  className = "",
}: {
  title: React.ReactNode;
  intro?: React.ReactNode;
  className?: string;
}) {
  return (
    <div data-reveal className={className}>
      <h2 className="wide max-w-4xl text-balance text-4xl sm:text-5xl lg:text-6xl">{title}</h2>
      {intro && <p className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-muted">{intro}</p>}
    </div>
  );
}

/** Page-level H1 for the standalone routes (/about, /work, ...). */
export function PageHeader({ title, intro }: { title: string; intro: string }) {
  return (
    <header className="stage text-on-stage">
      <Container className="pb-12 pt-16 sm:pb-16 sm:pt-24">
        {/* "Certifications" sets about 7.1em wide, so the size is capped to keep it on one line. */}
        <h1 className="poster max-w-5xl text-balance text-[length:min(3.75rem,calc((100vw-2rem)/7.2))] uppercase text-accent sm:leading-none sm:text-[length:min(6rem,calc((100vw-4rem)/7.2))]">{title}</h1>
        <p className="mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-on-stage/80">{intro}</p>
      </Container>
    </header>
  );
}
