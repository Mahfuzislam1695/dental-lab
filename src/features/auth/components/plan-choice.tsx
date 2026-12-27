"use client";

import { useFormContext } from "react-hook-form";

import { usePlansQuery } from "@/features/billing/queries";
import { formatMoney } from "@/lib/format";
import type { PlanId } from "@/types/billing";

/**
 * The subscription plans as radio cards. Must be rendered inside a
 * react-hook-form `<FormProvider>` whose values include `planId`.
 */
export function PlanChoice() {
  const { register } = useFormContext<{ planId: PlanId }>();
  const { data: plans = [] } = usePlansQuery();

  return (
    <fieldset className="mt-6">
      <legend className="ml-3 text-sm font-bold tracking-wide text-gray-700">Plan*</legend>
      <div className="mt-2 grid gap-2">
        {plans.map((plan) => (
          <label
            key={plan.id}
            className="flex cursor-pointer items-start gap-3 rounded-2xl border border-service-border bg-surface px-4 py-3 transition-colors hover:border-azure has-checked:border-azure has-checked:bg-file-row has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-indigo-500"
          >
            <input
              type="radio"
              value={plan.id}
              className="mt-1 accent-azure outline-none"
              {...register("planId")}
            />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-semibold text-ink">{plan.name}</span>
                <span className="text-sm font-semibold text-brand-solid-fg">
                  {plan.monthlyPrice === 0 ? "Free" : `${formatMoney(plan.monthlyPrice)} / month`}
                </span>
              </span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{plan.description}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
