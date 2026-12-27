import type { Metadata } from "next";

import { TERMS_SECTIONS } from "@/config/legal";
import { LegalDocument } from "@/features/landing/components/legal-document";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms that apply to labs using DentalLab.",
};

export default function Page() {
  return <LegalDocument title="Terms of Service" sections={TERMS_SECTIONS} />;
}
