import { FEATURES, SECTION_IDS } from "../content";
import { FeatureCard } from "./feature-card";
import { SectionEyebrow } from "./section-eyebrow";

export function FeaturesSection() {
  return (
    <section
      id={SECTION_IDS.features}
      aria-labelledby="features-heading"
      className="scroll-mt-20 py-16"
    >
      <div className="container mx-auto px-4">
        <SectionEyebrow centered>What You Get</SectionEyebrow>
        <h2 id="features-heading" className="mb-12 text-center text-3xl font-bold">
          One place for the whole order
        </h2>
        <ul className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <FeatureCard key={feature.title} feature={feature} />
          ))}
        </ul>
      </div>
    </section>
  );
}
