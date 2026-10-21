import Image from "next/image";
import { Words } from "@/components/Kinetic";

export function Container({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <div className={`mx-auto w-full max-w-page px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>;
}

/**
 * Section address, e.g. `02 ~/work ───── ui · api · db · cloud`. Every section
 * reads as one stop on the same path through the stack.
 */
export function SectionLabel({ index, path, layer }: { index: string; path: string; layer?: string }) {
  return (
    <p className="mb-5 flex items-center gap-3 font-mono text-xs text-muted sm:text-[13px]">
      <span className="text-accent-ink">{index}</span>
      <span className="text-ink">{path}</span>
      <span aria-hidden="true" className="h-px flex-1 bg-line" />
      {layer && <span className="hidden sm:inline">{layer}</span>}
    </p>
  );
}

export function SectionHead({
  title,
  intro,
  index,
  path,
  layer,
  className = "",
}: {
  title: React.ReactNode;
  intro?: React.ReactNode;
  index?: string;
  path?: string;
  layer?: string;
  className?: string;
}) {
  return (
    <div data-reveal className={className}>
      {index && path && <SectionLabel index={index} path={path} layer={layer} />}
      <h2 className="max-w-3xl text-balance text-4xl font-bold leading-[1.05] tracking-[-0.03em] sm:text-5xl">
        {typeof title === "string" ? <Words text={title} onView /> : title}
      </h2>
      {intro && <p className="mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-muted">{intro}</p>}
    </div>
  );
}

/** Page-level H1 for the standalone routes (/about, /work, ...). */
export function PageHeader({ title, intro }: { title: string; intro: string }) {
  return (
    <header className="border-b border-line">
      <Container className="py-10 sm:py-20">
        <h1 className="text-balance text-4xl font-bold leading-[1.05] tracking-[-0.03em] sm:text-6xl">{title}</h1>
        <p className="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-muted">{intro}</p>
      </Container>
    </header>
  );
}

/** Real screenshot inside a light browser chrome. */
export function BrowserFrame({
  src,
  alt,
  url,
  priority = false,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  className = "",
}: {
  src: string;
  alt: string;
  url?: string;
  priority?: boolean;
  sizes?: string;
  className?: string;
}) {
  const host = url ? url.replace(/^https?:\/\//, "").replace(/\/$/, "") : undefined;
  return (
    <div className={`overflow-hidden rounded-xl border border-line bg-surface shadow-lift ${className}`}>
      <div className="flex h-8 items-center gap-1.5 border-b border-line bg-sunken/60 px-3">
        <span className="h-2.5 w-2.5 rounded-full bg-ink/15" />
        <span className="h-2.5 w-2.5 rounded-full bg-ink/15" />
        <span className="h-2.5 w-2.5 rounded-full bg-ink/15" />
        {host && (
          <span className="mx-auto max-w-[60%] truncate rounded-md bg-surface px-3 py-0.5 font-mono text-xs text-muted">
            {host}
          </span>
        )}
      </div>
      <div className="relative aspect-[16/10] overflow-hidden bg-sunken">
        <Image src={src} alt={alt} fill priority={priority} sizes={sizes} className="object-cover object-top" />
      </div>
    </div>
  );
}
