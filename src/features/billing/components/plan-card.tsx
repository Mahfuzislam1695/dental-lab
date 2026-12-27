import { Check } from "lucide-react";

import { SolidButton } from "@/components/shared/solid-button";
import { cn } from "@/lib/utils";
import type { Plan } from "@/types/billing";

import { formatPlanPrice } from "./plan-price";

interface PlanCardProps {
  plan: Plan;
  /** True for the plan the lab is on. */
  current: boolean;
  currency: string;
  /** Starts the switch to this plan. Not used for the current plan. */
  onSwitch: () => void;
}

/** One plan with its price and features, and the button that switches to it. */
export function PlanCard({ plan, current, currency, onSwitch }: PlanCardProps) {
  return (
    <article
      className={cn(
        "flex w-full flex-col rounded-xl border p-4 text-left",
        current ? "border-brand-solid-fg bg-tile" : "border-rule bg-surface"
      )}
    >
      <h3 className="text-lg font-bold text-ink">{plan.name}</h3>
      <p className="mt-1 text-xl font-bold text-brand-solid-fg">
        {formatPlanPrice(plan, currency)}
      </p>
      <p className="mt-1 text-sm text-label">{plan.description}</p>
      <ul className="my-4 grid gap-2 text-sm text-ink">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2">
            <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-action" />
            {feature}
          </li>
        ))}
      </ul>
      <div className="mt-auto">
        {current ? (
          <p className="inline-flex h-6 items-center rounded-2xl bg-active-bg px-3 text-sm text-active">
            Current plan
          </p>
        ) : (
          <SolidButton variant="outline" className="w-full py-2" onClick={onSwitch}>
            Switch to {plan.name}
          </SolidButton>
        )}
      </div>
    </article>
  );
}
