import type { Metadata } from "next";

import { SignupScreen } from "@/features/auth/components/signup-screen";

export const metadata: Metadata = { title: "Create account" };

export default function SignupPage() {
  return <SignupScreen />;
}
