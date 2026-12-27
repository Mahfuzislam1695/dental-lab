import { AuthLink } from "./auth-link";
import { AuthShell } from "./auth-shell";
import { ForgotPasswordForm } from "./forgot-password-form";

export function ForgotPasswordScreen() {
  return (
    <AuthShell subtitle="Enter your email address to reset your password">
      <ForgotPasswordForm />
      <p className="mt-6 text-center text-sm text-gray-500">
        Remembered it? <AuthLink href="/login">Back to sign in</AuthLink>
      </p>
    </AuthShell>
  );
}
