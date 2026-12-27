import type { Metadata } from "next";

import { siteConfig } from "@/config/site";
import { ContactForm } from "@/features/contact/components/contact-form";
import { PublicPageShell } from "@/features/landing/components/public-page-shell";

export const metadata: Metadata = {
  title: "Contact",
  description: `Questions about ${siteConfig.name}, your account or your plan? Write to us.`,
};

export default function ContactPage() {
  return (
    <PublicPageShell
      title="Contact us"
      lead="Questions about the product, your account or your plan? Send us a message."
    >
      <ContactForm />
    </PublicPageShell>
  );
}
