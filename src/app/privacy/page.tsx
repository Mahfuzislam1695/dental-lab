import type { Metadata } from "next";

import { PRIVACY_SECTIONS } from "@/config/legal";
import { LegalDocument } from "@/features/landing/components/legal-document";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What data DentalLab stores, why, and who sees it.",
};

export default function Page() {
  return <LegalDocument title="Privacy Policy" sections={PRIVACY_SECTIONS} />;
}
