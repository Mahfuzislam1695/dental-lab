import { AudiencesSection } from "./audiences-section";
import { CtaSection } from "./cta-section";
import { FaqSection } from "./faq-section";
import { FeaturesSection } from "./features-section";
import { HeroSection } from "./hero-section";
import { PrescriptionSection } from "./prescription-section";
import { PricingSection } from "./pricing-section";
import { ProcessSection } from "./process-section";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/** The public marketing page at `/home`. */
export function LandingPage() {
  return (
    <div className="text-ink">
      <SiteHeader />
      <main>
        <HeroSection />
        <ProcessSection />
        <PrescriptionSection />
        <FeaturesSection />
        {/* These two share one dark band. */}
        <div className="bg-sidebar">
          <AudiencesSection />
          <CtaSection />
        </div>
        <div className="bg-app py-24">
          <div className="mx-auto max-w-6xl px-6">
            <PricingSection />
          </div>
        </div>
        <FaqSection />
      </main>
      <SiteFooter />
    </div>
  );
}
