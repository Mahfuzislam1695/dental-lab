import type { Metadata } from "next";

import { ResetPasswordScreen } from "@/features/auth/components/reset-password-screen";

export const metadata: Metadata = {
  title: "Reset password",
  // Reset links carry a one-time token and have no place in a search index.
  robots: { index: false },
};

export default function ResetPasswordPage() {
  return <ResetPasswordScreen />;
}
