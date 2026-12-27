import type { Metadata } from "next";

import { VerifyEmailScreen } from "@/features/auth/components/verify-email-screen";

export const metadata: Metadata = {
  title: "Confirm email address",
  // Confirmation links carry a one-time token and have no place in a search index.
  robots: { index: false },
};

export default function VerifyEmailPage() {
  return <VerifyEmailScreen />;
}
