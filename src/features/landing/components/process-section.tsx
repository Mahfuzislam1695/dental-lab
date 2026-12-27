import { PROCESS_STEPS, SECTION_IDS } from "../content";
import { ProcessStepItem } from "./process-step-item";
import { SectionEyebrow } from "./section-eyebrow";

export function ProcessSection() {
  return (
    <section
      id={SECTION_IDS.howItWorks}
      aria-labelledby="process-heading"
      className="scroll-mt-20 bg-surface py-16 text-center"
    >
      <div className="mx-auto max-w-5xl px-4">
        <SectionEyebrow centered>Our Process</SectionEyebrow>
        <h2 id="process-heading" className="mb-6 text-4xl font-bold text-gray-800">
          How it works
        </h2>
        <p className="mx-auto mb-12 max-w-2xl text-gray-600">
          Every order follows the same three steps, and both labs see where it stands at any moment.
        </p>
        <ol className="grid gap-8 sm:grid-cols-3">
          {PROCESS_STEPS.map((step) => (
            <ProcessStepItem key={step.number} step={step} />
          ))}
        </ol>
      </div>
    </section>
  );
}
