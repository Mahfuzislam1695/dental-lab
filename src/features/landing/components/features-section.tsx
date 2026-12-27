import { FEATURES, SECTION_IDS } from "../content";
import { FeatureCard } from "./feature-card";
import { SectionEyebrow } from "./section-eyebrow";

export function FeaturesSection() {
  return (
    <section
      id={SECTION_IDS.features}
      aria-labelledby="features-heading"
      className="scroll-mt-16 bg-app py-24"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div className="max-w-2xl">
          <SectionEyebrow>What You Get</SectionEyebrow>
          <h2 id="features-heading" className="text-4xl font-semibold tracking-tight text-ink">
            One place for the whole order
          </h2>
        </div>
        <ul className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <FeatureCard key={feature.title} feature={feature} index={index} />
          ))}
        </ul>
      </div>
    </section>
  );
}
