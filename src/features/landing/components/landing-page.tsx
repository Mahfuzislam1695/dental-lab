import { AudiencesSection } from "./audiences-section";
import { CtaSection } from "./cta-section";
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
    // `text-strong`: the landing page uses plain black body copy, not the app's ink colour.
    <div className="text-strong">
      <SiteHeader />
      <main>
        <HeroSection />
        <ProcessSection />
        <PrescriptionSection />
        <FeaturesSection />
        {/* These two share one gradient backdrop. */}
        <div className="bg-linear-to-b from-[#6e44ff] to-[#b06ab3] py-8">
          <AudiencesSection />
          <CtaSection />
        </div>
        <div className="bg-surface py-16">
          <div className="mx-auto max-w-6xl px-6">
            <PricingSection />
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
