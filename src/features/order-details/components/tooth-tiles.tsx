"use client";

import { ToothIcon } from "@/components/order-forms/tooth-icon";
import { useToothNumbering } from "@/hooks/use-tooth-numbering";
import { formatTooth, isArchCode } from "@/lib/teeth";
import { cn } from "@/lib/utils";
import type { ServiceDetail } from "@/types/order";

interface ToothTilesProps {
  services: ServiceDetail[];
  /** Tooth or arch code of the highlighted tile. */
  selected: number | undefined;
  onSelect: (target: number) => void;
}

/** One tile per ordered tooth or arch; choosing a tile shows its details. */
export function ToothTiles({ services, selected, onSelect }: ToothTilesProps) {
  const numbering = useToothNumbering();

  return (
    <ul
      aria-label="Ordered teeth"
      className="my-2 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5 md:gap-6"
    >
      {services.map((service) => {
        const active = service.teethName === selected;
        const isArch = isArchCode(service.teethName);
        return (
          <li key={service.teethName}>
            <button
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(service.teethName)}
              className={cn(
                "size-full rounded-lg px-1 py-4 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                active ? "bg-azure text-white" : "bg-tooth text-[#878789] hover:bg-panel-closed"
              )}
            >
              <span
                className={cn(
                  "flex items-center justify-center font-bold",
                  isArch ? "text-base" : "text-2xl"
                )}
              >
                {!isArch && <ToothIcon className="size-10.5" />}
                {formatTooth(service.teethName, numbering)}
              </span>
              <span className="text-sm font-semibold">{service.productName}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
