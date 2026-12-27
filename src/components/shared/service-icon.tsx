import Image from "next/image";

import { cn } from "@/lib/utils";

/** Pictures by product key. Products added later fall back to a plain tooth. */
const SERVICE_IMAGES: Record<string, string> = {
  crown: "/assets/dental-crown.png",
  bridge: "/assets/bridge.png",
  implant: "/assets/implant.png",
};

const FALLBACK_IMAGE = "/assets/tooth.png";

interface ServiceIconProps {
  /** Product key, e.g. `crown`. */
  service: string;
  className?: string;
}

/** Dotted tile with the picture of a dental service. Decorative: pair it with the service name. */
export function ServiceIcon({ service, className }: ServiceIconProps) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg border border-dotted border-tile-border bg-tile",
        className
      )}
    >
      <Image
        src={SERVICE_IMAGES[service] ?? FALLBACK_IMAGE}
        alt=""
        width={40}
        height={40}
        className="h-10 w-auto"
      />
    </span>
  );
}
