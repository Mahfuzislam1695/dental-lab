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
  /** How the monthly price compares with the current plan, e.g. `$20.00 more per month`. */
  priceNote?: string;
  /** True when the plan costs more than the current one. */
  upgrade?: boolean;
  /** Starts the switch to this plan. Not used for the current plan. */
  onSwitch: () => void;
}

/** One plan with its price and features, and the button that switches to it. */
export function PlanCard({ plan, current, currency, priceNote, upgrade, onSwitch }: PlanCardProps) {
  return (
    <article
      className={cn(
        "relative flex w-full flex-col rounded-2xl border p-5 text-left",
        current
          ? "border-brand-solid-fg bg-pale-button ring-1 ring-brand-solid-fg"
          : "border-rule bg-surface"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-ink">{plan.name}</h3>
        {current && (
          <p className="inline-flex h-6 items-center gap-1 rounded-full bg-brand-solid px-2.5 text-xs font-medium text-white">
            <Check aria-hidden className="size-3.5" />
            Current plan
          </p>
        )}
      </div>
      <p className="mt-2 font-heading text-2xl font-semibold text-ink">
        {formatPlanPrice(plan, currency)}
      </p>
      <p className="mt-0.5 min-h-4 text-xs text-label">{priceNote}</p>
      <p className="mt-2 text-sm text-ink-soft">{plan.description}</p>
      <ul className="my-4 grid gap-2 border-t border-rule pt-4 text-sm text-ink">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2">
            <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-fg" />
            {feature}
          </li>
        ))}
      </ul>
      {!current && (
        <div className="mt-auto">
          <SolidButton
            variant={upgrade ? "solid" : "outline"}
            className="w-full py-2"
            onClick={onSwitch}
          >
            Switch to {plan.name}
          </SolidButton>
        </div>
      )}
    </article>
  );
}
