import { foundations, stackLayers } from "@/content/skills";
import { TechList } from "@/components/TechList";
import { StackFilm } from "./StackFilm";

// Top slab to bottom slab, with the point in the film where each one is free.
const slabs = [
  { id: "interface", at: 0.1 },
  { id: "api", at: 0.4 },
  { id: "data", at: 0.6 },
  { id: "cloud", at: 0.74 },
  { id: "ops", at: 0.88 },
];
const ai = stackLayers.find((l) => l.id === "ai")!;

export function Stack() {
  return (
    <section id="stack" data-film="" className="film relative bg-film text-on-stage">
      <div className="film-scroll">
      <div className="film-pin lg:grid lg:grid-cols-[0.8fr_auto_1.25fr] lg:items-center">
        <div className="relative z-10 px-4 pt-8 sm:px-8 lg:self-start lg:pl-12 lg:pr-0 lg:pt-[10vh]">
          <h2 className="wide max-w-[11ch] text-4xl sm:text-5xl xl:text-6xl">Every layer of the stack</h2>
          <p className="mt-5 hidden max-w-[22rem] text-pretty text-lg leading-relaxed text-on-stage/75 lg:block">
            Interface, API, data, cloud and the Linux box underneath. I have shipped work at each one.
          </p>
        </div>

        <StackFilm className="film-frame mx-auto aspect-square h-auto w-[min(100%,46vh)] lg:h-[var(--film-h)] lg:w-auto" />

        <ol className="film-layers grid px-4 pb-8 sm:px-8 lg:pb-0 lg:pl-0 lg:pr-12">
          {slabs.map(({ id, at }) => {
            const layer = stackLayers.find((l) => l.id === id)!;
            return (
              <li key={id} data-at={at} className="film-layer self-center">
                <h3 className="text-lg font-semibold tracking-tight sm:text-xl xl:text-2xl">{layer.label}</h3>
                <TechList items={layer.items} compact onNavy className="mt-2 max-w-xl" />
              </li>
            );
          })}
        </ol>
      </div>
      </div>

      <div className="relative grid gap-8 px-4 pb-16 sm:px-8 md:grid-cols-2 lg:px-12 lg:pb-20">
        <div>
          <h3 className="text-xl font-semibold tracking-tight">AI tools and models</h3>
          <TechList items={ai.items} onNavy className="mt-4" />
        </div>
        <div>
          <h3 className="text-xl font-semibold tracking-tight">Computer science</h3>
          <p className="mt-1 max-w-xl text-pretty text-on-stage/75">{foundations.join(", ")}</p>
        </div>
      </div>
    </section>
  );
}
