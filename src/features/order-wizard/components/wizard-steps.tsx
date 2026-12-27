import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

const STEPS = ["Order details", "Payment", "Done"] as const;

/** The three steps of placing an order, with the current one marked. */
export function WizardSteps({ current }: { current: 0 | 1 | 2 }) {
  return (
    <ol aria-label="Steps" className="flex flex-wrap items-center gap-x-3 gap-y-2">
      {STEPS.map((step, index) => {
        const done = index < current || current === 2;
        const active = index === current && current !== 2;
        return (
          <li
            key={step}
            aria-current={active ? "step" : undefined}
            className="flex items-center gap-2"
          >
            {index > 0 && (
              <span
                aria-hidden
                className={cn(
                  "h-0.5 w-8 rounded-full",
                  done || active ? "bg-brand-solid" : "bg-rule"
                )}
              />
            )}
            <span
              className={cn(
                "flex size-7 items-center justify-center rounded-full border-2 font-mono text-xs font-semibold",
                done && "border-brand-solid bg-brand-solid text-white",
                active && "border-wax bg-wax text-[#2a1a00] ring-4 ring-wax/25",
                !done && !active && "border-rule bg-surface text-label"
              )}
            >
              {done ? <Check aria-hidden className="size-4" /> : index + 1}
            </span>
            <span className={cn("text-sm", active ? "font-semibold text-ink" : "text-label")}>
              {step}
              {done && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
