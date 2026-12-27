import type { UseFormRegisterReturn } from "react-hook-form";

import { errorId } from "@/components/shared/form-field";

import { AuthLink } from "./auth-link";

interface TermsCheckboxProps {
  /** `register("acceptTerms")` of the form the checkbox belongs to. */
  registration: UseFormRegisterReturn<"acceptTerms">;
  error?: string;
}

/** The consent every new account gives: terms of service and privacy policy. */
export function TermsCheckbox({ registration, error }: TermsCheckboxProps) {
  return (
    <div className="mt-6">
      <label className="flex items-start gap-3 text-sm text-gray-700">
        <input
          type="checkbox"
          id="acceptTerms"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId("acceptTerms") : undefined}
          className="mt-0.5 size-4 shrink-0 accent-brand-solid"
          {...registration}
        />
        <span>
          I accept the{" "}
          <AuthLink href="/terms" target="_blank">
            Terms of Service
          </AuthLink>{" "}
          and the{" "}
          <AuthLink href="/privacy" target="_blank">
            Privacy Policy
          </AuthLink>
          .
        </span>
      </label>
      {error && (
        <p id={errorId("acceptTerms")} role="alert" className="mt-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
