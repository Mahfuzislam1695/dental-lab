import { ChevronDown } from "lucide-react";

import { FAQS } from "../content";
import { SectionEyebrow } from "./section-eyebrow";

/** The questions labs ask before signing up, answered in place. */
export function FaqSection() {
  return (
    <section aria-labelledby="faq-heading" className="bg-surface py-24">
      <div className="mx-auto grid max-w-6xl gap-12 px-6 lg:grid-cols-[1fr_1.6fr]">
        <div>
          <SectionEyebrow>Good to know</SectionEyebrow>
          <h2 id="faq-heading" className="text-4xl font-semibold tracking-tight text-ink">
            Questions and answers
          </h2>
          <p className="mt-4 text-lg text-label">
            The things labs ask most often before they place or receive their first order.
          </p>
        </div>
        <div className="divide-y divide-rule border-y border-rule">
          {FAQS.map(({ question, answer }) => (
            <details key={question} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-left font-heading text-xl font-semibold text-ink marker:hidden hover:text-brand-fg focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                {question}
                <ChevronDown
                  aria-hidden
                  className="size-5 shrink-0 text-brand-fg transition-transform group-open:rotate-180"
                />
              </summary>
              <p className="pr-9 pb-5 text-ink-soft">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
