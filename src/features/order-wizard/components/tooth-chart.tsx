"use client";

import Image from "next/image";

import { useToothNumbering } from "@/hooks/use-tooth-numbering";
import { TOOTH_QUADRANTS } from "@/lib/constants/teeth";
import { formatTooth } from "@/lib/teeth";
import { cn } from "@/lib/utils";

interface ToothChartProps {
  /** Teeth picked for the service being added. */
  selected: readonly number[];
  /** Teeth that already have a service; shown as picked and not clickable. */
  locked: readonly number[];
  onToggle: (tooth: number) => void;
}

/** Quadrants in reading order, with the rules that draw the cross between them. */
const QUADRANTS = [
  { teeth: TOOTH_QUADRANTS.upperRight, border: "border-b xl:border-r" },
  { teeth: TOOTH_QUADRANTS.upperLeft, border: "border-b" },
  { teeth: TOOTH_QUADRANTS.lowerRight, border: "max-xl:border-b xl:border-r" },
  { teeth: TOOTH_QUADRANTS.lowerLeft, border: "" },
] as const;

/** The tooth chart: every tooth is a toggle button, numbered in the user's system. */
export function ToothChart({ selected, locked, onToggle }: ToothChartProps) {
  const numbering = useToothNumbering();

  return (
    <div
      role="group"
      aria-label="Teeth"
      className="grid rounded border border-service-border bg-service p-2 xl:grid-cols-2"
    >
      {QUADRANTS.map(({ teeth, border }) => (
        <div key={teeth[0]} className={cn("grid grid-cols-8 gap-0.5 border-grid-line p-1", border)}>
          {teeth.map((tooth) => {
            const isLocked = locked.includes(tooth);
            const isPicked = isLocked || selected.includes(tooth);
            const label = formatTooth(tooth, numbering);
            return (
              <div key={tooth}>
                <button
                  type="button"
                  aria-label={`Tooth ${label}`}
                  aria-pressed={isPicked}
                  disabled={isLocked}
                  onClick={() => onToggle(tooth)}
                  className={cn(
                    "w-full rounded border border-tooth-border text-center transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50",
                    numbering === "palmer" ? "text-[11px] leading-5" : "text-[13px]",
                    isPicked ? "bg-brand text-white" : "bg-tooth text-strong hover:bg-brand/15"
                  )}
                >
                  {label}
                </button>
                <Image
                  src="/assets/teeth/incisor.png"
                  alt=""
                  width={40}
                  height={40}
                  className="mx-auto h-auto w-10"
                />
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
