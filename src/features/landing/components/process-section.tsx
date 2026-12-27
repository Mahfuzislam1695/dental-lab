import { PROCESS_STEPS, SECTION_IDS } from "../content";
import { ProcessStepItem } from "./process-step-item";
import { SectionEyebrow } from "./section-eyebrow";

export function ProcessSection() {
  return (
    <section
      id={SECTION_IDS.howItWorks}
      aria-labelledby="process-heading"
      className="scroll-mt-16 bg-surface py-24"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div className="max-w-2xl">
          <SectionEyebrow>Our Process</SectionEyebrow>
          <h2 id="process-heading" className="text-4xl font-semibold tracking-tight text-ink">
            How it works
          </h2>
          <p className="mt-4 text-lg text-label">
            Every order follows the same three steps, and both labs see where it stands at any
            moment.
          </p>
        </div>
        <ol className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-rule bg-rule sm:grid-cols-3">
          {PROCESS_STEPS.map((step) => (
            <ProcessStepItem key={step.number} step={step} />
          ))}
        </ol>
      </div>
    </section>
  );
}
