import { AuthLink } from "./auth-link";
import { AuthShell } from "./auth-shell";
import { SignupForm } from "./signup-form";

export function SignupScreen() {
  return (
    <AuthShell subtitle="Create an account for your lab">
      <SignupForm />
      <p className="mt-6 text-sm text-label">
        Already have an account? <AuthLink href="/login">Sign in</AuthLink>
      </p>
    </AuthShell>
  );
}
