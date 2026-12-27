import type { Metadata } from "next";

import { siteConfig } from "@/config/site";
import { LandingPage } from "@/features/landing/components/landing-page";

export const metadata: Metadata = {
  title: siteConfig.tagline,
  description: siteConfig.description,
};

export default function HomePage() {
  return <LandingPage />;
}
