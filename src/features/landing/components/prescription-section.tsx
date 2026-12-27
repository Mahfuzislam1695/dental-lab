import Image from "next/image";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

import { PRESCRIPTION_HIGHLIGHTS, WORK_TYPES } from "../content";
import { SectionEyebrow } from "./section-eyebrow";

/** What a digital prescription holds, next to the kinds of work that can be ordered. */
export function PrescriptionSection() {
  return (
    <section aria-labelledby="prescription-heading" className="py-16">
      <div className="container mx-auto flex flex-col items-center gap-12 px-4 lg:flex-row">
        <div className="w-full lg:w-1/2">
          <SectionEyebrow>Digital prescriptions</SectionEyebrow>
          <h2 id="prescription-heading" className="mb-6 text-3xl font-bold">
            Everything the lab needs, on one order
          </h2>
          <p className="mb-8">
            A prescription carries the full case, so the service lab can start without asking for
            missing details.
          </p>
          <ul className="space-y-4">
            {PRESCRIPTION_HIGHLIGHTS.map((highlight) => (
              <li key={highlight} className="flex items-start">
                <Check aria-hidden className="mr-2 size-6 shrink-0 text-purple-600" />
                <span>{highlight}</span>
              </li>
            ))}
          </ul>
        </div>
        <ul className="grid w-full grid-cols-3 gap-4 lg:w-1/2">
          {WORK_TYPES.map((workType) => (
            <li
              key={workType.label}
              className="flex flex-col items-center rounded-lg bg-muted px-2 py-6 text-center"
            >
              <Image
                src={workType.image}
                alt={workType.alt}
                width={96}
                height={96}
                className={cn("size-16 sm:size-24", workType.lineDrawing && "dark:invert")}
              />
              <span className="mt-4 font-semibold">{workType.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
