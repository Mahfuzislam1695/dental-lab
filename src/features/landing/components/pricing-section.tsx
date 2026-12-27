import { SECTION_IDS } from "../content";
import { PricingPlans } from "./pricing-plans";
import { SectionEyebrow } from "./section-eyebrow";

export function PricingSection() {
  return (
    <section id={SECTION_IDS.pricing} aria-labelledby="pricing-heading" className="scroll-mt-16">
      <div className="max-w-2xl">
        <SectionEyebrow>A plan for every size of lab</SectionEyebrow>
        <h2 id="pricing-heading" className="text-4xl font-semibold tracking-tight text-ink">
          Pricing
        </h2>
        <p className="mt-4 text-lg text-label">
          Plans differ in the number of employee accounts, orders per month and features.
        </p>
      </div>
      <PricingPlans />
    </section>
  );
}
