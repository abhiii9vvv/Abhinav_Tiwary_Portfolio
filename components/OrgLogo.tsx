import Image from "next/image";
import { BrandIcon } from "@/components/BrandIcon";

const orgLogos: Record<string, string> = {
  "LifeHerba × Global Pact": "/brand-icons/lifeherba.webp",
  SkyCodeHub: "/brand-icons/skycodehub.svg",
  "Unessa Foundation": "/brand-icons/unessa.png",
};

/** Organisation mark with no tile behind it. */
export function OrgLogo({ org, className = "h-12 w-12" }: { org: string; className?: string }) {
  const src = orgLogos[org];
  if (!src) return <BrandIcon name={org} className={className} />;
  return (
    <span className={`relative block shrink-0 ${className}`}>
      <Image src={src} alt="" fill sizes="80px" className="object-contain" />
    </span>
  );
}
