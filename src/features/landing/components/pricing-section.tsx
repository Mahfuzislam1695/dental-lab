import { PLANS } from "@/config/plans";

import { SECTION_IDS } from "../content";
import { PlanCard } from "./plan-card";

export function PricingSection() {
  return (
    <section id={SECTION_IDS.pricing} aria-labelledby="pricing-heading" className="scroll-mt-20">
      <div className="text-center">
        <h2
          id="pricing-heading"
          className="text-2xl font-semibold tracking-wide text-gray-800 uppercase"
        >
          Pricing
        </h2>
        <p className="mt-2 text-gray-600">A plan for every size of lab</p>
        <p className="mt-2 text-sm text-gray-500">
          Plans differ in the number of employee accounts and orders per month.
        </p>
      </div>
      <ul className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        {PLANS.map((plan) => (
          <PlanCard key={plan.id} plan={plan} />
        ))}
      </ul>
    </section>
  );
}
