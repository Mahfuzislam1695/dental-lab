"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { fieldA11y } from "@/components/shared/form-field";
import { GradientButton } from "@/components/shared/gradient-button";
import { PasswordInput } from "@/components/shared/password-input";
import { roundedInputClass } from "@/components/shared/rounded-input";
import { isApiError, type ApiErrorCode } from "@/lib/api-error";

import { useLoginMutation } from "../queries";
import { loginSchema, type LoginInput } from "../schemas";
import { AuthField } from "./auth-field";
import { AuthLink } from "./auth-link";

const LOGIN_ERRORS: Partial<Record<ApiErrorCode, string>> = {
  USER_NOT_FOUND: "No user found. Please create an account",
  WRONG_PASSWORD: "User email and Password is not correct",
  INACTIVE_USER: "User is inactive. Please contact support to activate your account.",
  ACCOUNT_LOCKED: "Too many failed attempts. Try again in a minute",
  INVALID_TOKEN: "The code is not correct. Enter the current code of your authenticator app.",
};

interface LoginFormProps {
  /** Lets the demo-account list prefill the form. */
  values?: LoginInput;
}

export function LoginForm({ values }: LoginFormProps) {
  const router = useRouter();
  const login = useLoginMutation();
  // Accounts with two-step sign-in are asked for a code once the password was right.
  const [needsCode, setNeedsCode] = useState(false);
  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { emailAddress: "", password: "" },
    values,
  });

  const onSubmit = handleSubmit((input) => {
    login.mutate(input, {
      onSuccess: () => router.replace("/"),
      onError: (error) => {
        if (isApiError(error, "MFA_REQUIRED")) {
          setNeedsCode(true);
          // The field is mounted by this state change; focus it once it exists.
          setTimeout(() => setFocus("code"));
          return;
        }
        const message = isApiError(error) ? LOGIN_ERRORS[error.code] : undefined;
        toast.error(message ?? "Could not sign in. Please try again.");
      },
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="mt-2">
      <AuthField label="User email*" htmlFor="emailAddress" error={errors.emailAddress?.message}>
        <input
          type="email"
          autoComplete="username"
          placeholder="user email"
          className={roundedInputClass}
          {...fieldA11y("emailAddress", errors.emailAddress?.message)}
          {...register("emailAddress")}
        />
      </AuthField>

      <AuthField label="Password" htmlFor="password" error={errors.password?.message}>
        <PasswordInput
          autoComplete="current-password"
          placeholder="enter your password"
          maxLength={20}
          className={roundedInputClass}
          {...fieldA11y("password", errors.password?.message)}
          {...register("password")}
        />
      </AuthField>
      <p className="mt-2 text-right text-sm">
        <AuthLink href="/forgot-password">Forgot password?</AuthLink>
      </p>

      {needsCode && (
        <AuthField label="Authentication code*" htmlFor="code" error={errors.code?.message}>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="6-digit code from your authenticator app"
            maxLength={6}
            className={roundedInputClass}
            {...fieldA11y("code", errors.code?.message)}
            {...register("code")}
          />
        </AuthField>
      )}

      <div className="mt-12 flex items-center justify-center">
        <GradientButton type="submit" loading={login.isPending}>
          {needsCode ? "Verify and sign in" : "Login"}
        </GradientButton>
      </div>
    </form>
  );
}
