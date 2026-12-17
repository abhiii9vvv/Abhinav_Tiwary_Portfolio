import { BrandIcon, hasBrand } from "@/components/BrandIcon";

const label = (name: string) => name.replace(" API", "");

/**
 * Tools with their real marks, drawn straight on the page. Near-black marks take
 * the text color so they hold up on navy (`onNavy`) and in dark mode.
 */
export function TechList({
  items,
  compact = false,
  onNavy = false,
  className = "",
}: {
  items: string[];
  compact?: boolean;
  onNavy?: boolean;
  className?: string;
}) {
  return (
    <ul className={`flex flex-wrap items-center ${compact ? "gap-x-4 gap-y-1.5" : "gap-x-5 gap-y-2.5"} ${className}`}>
      {items.map((name) => (
        <li key={name} className="inline-flex items-center gap-2.5">
          {hasBrand(name) && <BrandIcon name={name} onNavy={onNavy} className={compact ? "h-6 w-6" : "h-7 w-7"} />}
          <span className={compact ? "text-sm" : "text-sm sm:text-base"}>{label(name)}</span>
        </li>
      ))}
    </ul>
  );
}
