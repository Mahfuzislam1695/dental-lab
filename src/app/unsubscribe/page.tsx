import type { Metadata } from "next";

import { PublicPageShell } from "@/features/landing/components/public-page-shell";
import { UnsubscribeForm } from "@/features/landing/components/unsubscribe-form";

export const metadata: Metadata = {
  title: "Unsubscribe",
  // Reached from a link in an email, not from a search.
  robots: { index: false },
};

export default function UnsubscribePage() {
  return (
    <PublicPageShell
      title="Unsubscribe from the newsletter"
      lead="Enter the address that should no longer receive product updates."
    >
      <UnsubscribeForm />
    </PublicPageShell>
  );
}
