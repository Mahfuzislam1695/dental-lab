import Image from "next/image";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

import { PRESCRIPTION_HIGHLIGHTS, WORK_TYPES } from "../content";
import { SectionEyebrow } from "./section-eyebrow";

/** What a digital prescription holds, next to the kinds of work that can be ordered. */
export function PrescriptionSection() {
  return (
    <section aria-labelledby="prescription-heading" className="bg-surface py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 lg:grid-cols-2">
        <div>
          <SectionEyebrow>Digital prescriptions</SectionEyebrow>
          <h2
            id="prescription-heading"
            className="text-4xl font-semibold tracking-tight text-balance text-ink"
          >
            Everything the lab needs, on one order
          </h2>
          <p className="mt-4 text-lg text-label">
            A prescription carries the full case, so the service lab can start without asking for
            missing details.
          </p>
          <ul className="mt-8 divide-y divide-rule border-y border-rule">
            {PRESCRIPTION_HIGHLIGHTS.map((highlight) => (
              <li key={highlight} className="flex items-start gap-3 py-3 text-ink-soft">
                <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-brand-fg" />
                <span>{highlight}</span>
              </li>
            ))}
          </ul>
        </div>
        <ul className="grid grid-cols-3 gap-4">
          {WORK_TYPES.map((workType) => (
            <li
              key={workType.label}
              className="flex flex-col items-center rounded-2xl border border-rule bg-surface px-2 py-8 text-center shadow-paper"
            >
              <Image
                src={workType.image}
                alt={workType.alt}
                width={96}
                height={96}
                className={cn("size-16 sm:size-24", workType.lineDrawing && "dark:invert")}
              />
              <span className="mt-5 font-mono text-xs font-medium tracking-widest text-ink uppercase">
                {workType.label}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
