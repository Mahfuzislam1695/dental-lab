"use client";

import { usePlansQuery } from "@/features/billing/queries";

import { PlanCard } from "./plan-card";

/** The plans as the platform admin has set them; the defaults until those are read. */
export function PricingPlans() {
  const { data: plans = [] } = usePlansQuery();

  return (
    <ul className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
      {plans.map((plan) => (
        <PlanCard key={plan.id} plan={plan} />
      ))}
    </ul>
  );
}
