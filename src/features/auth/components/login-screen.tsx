"use client";

import { useState } from "react";

import type { LoginInput } from "../schemas";
import { AuthLink } from "./auth-link";
import { AuthShell } from "./auth-shell";
import { DemoAccounts } from "./demo-accounts";
import { LoginForm } from "./login-form";

export function LoginScreen() {
  const [prefill, setPrefill] = useState<LoginInput>();

  return (
    <AuthShell subtitle="Please sign in to your account">
      <LoginForm values={prefill} />
      <p className="mt-6 text-center text-sm text-gray-500">
        New to Dental Lab? <AuthLink href="/signup">Create an account</AuthLink>
      </p>
      <DemoAccounts onPick={setPrefill} />
    </AuthShell>
  );
}
