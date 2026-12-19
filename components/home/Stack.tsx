import { foundations, stackLayers } from "@/content/skills";
import { brandFor, isInkBrand } from "@/lib/brands";
import { StackKeys, type KeyRow, type KeyTool } from "./StackKeys";

// Line icons for skills with no brand mark, so every key carries a picture, not a word.
const glyphs: Record<string, string> = {
  "System monitoring": "M3 12h4l3-8 4 16 3-8h4",
  Troubleshooting:
    "M14.7 6.3a4 4 0 0 0 5 5L21 13l-8 8-3-3 1.3-1.3a4 4 0 0 0-5-5L3 10l3-3 3 3 1.3-1.3a4 4 0 0 1 4.4-2.4Z",
  "Incident triage": "M12 3 2 20h20L12 3Z M12 10v4 M12 17.5v.01",
  "DNS, HTTP, TCP/IP": "M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0Z M3 12h18 M12 3a14 14 0 0 1 0 18 M12 3a14 14 0 0 0 0 18",
};

const STAGE = "#ECF0F8";
// Brand blues that sink into the navy are lifted toward white so they still read.
const lift = new Set(["PostgreSQL", "MySQL"]);
const lighten = (hex: string) =>
  "#" +
  [0, 2, 4]
    .map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.55 + 255 * 0.45).toString(16).padStart(2, "0"))
    .join("");

const order = ["interface", "api", "data", "cloud", "ops", "ai"];
const rows: KeyRow[] = order.map((id) => {
  const layer = stackLayers.find((l) => l.id === id)!;
  return {
    label: layer.label,
    role: layer.role,
    tools: layer.items.flatMap<KeyTool>((name) => {
      const brand = brandFor(name);
      if (brand) {
        const color = isInkBrand(brand.hex) ? STAGE : lift.has(name) ? lighten(brand.hex) : `#${brand.hex}`;
        return [{ name: name.replace(" API", ""), path: brand.path, stroke: false, color }];
      }
      return glyphs[name] ? [{ name, path: glyphs[name], stroke: true, color: STAGE }] : [];
    }),
  };
});

export function Stack() {
  return (
    <section id="stack" className="bg-film py-24 text-on-stage sm:py-32">
      <div className="mx-auto w-full max-w-page px-4 sm:px-8 lg:px-12">
        <StackKeys rows={rows} />
        <p className="mt-10 max-w-3xl text-pretty text-on-stage/60">
          <span className="font-semibold text-on-stage">Computer science: </span>
          {foundations.join(", ")}
        </p>
      </div>
    </section>
  );
}
