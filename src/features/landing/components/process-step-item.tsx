import { cn } from "@/lib/utils";

import type { ProcessStep } from "../content";

export function ProcessStepItem({ step }: { step: ProcessStep }) {
  return (
    <li className="text-center">
      <div
        className={cn(
          "mb-4 inline-flex size-24 items-center justify-center rounded-full text-3xl font-bold text-white",
          step.badgeClassName
        )}
      >
        {step.number}
      </div>
      <h3 className="mb-2 text-xl font-semibold text-gray-800">{step.title}</h3>
      <p className="text-gray-600">{step.description}</p>
    </li>
  );
}
