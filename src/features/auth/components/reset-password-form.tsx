"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { fieldA11y } from "@/components/shared/form-field";
import { GradientButton } from "@/components/shared/gradient-button";
import { PasswordInput } from "@/components/shared/password-input";
import { roundedInputClass } from "@/components/shared/rounded-input";
import { isApiError } from "@/lib/api-error";

import { useResetPasswordMutation } from "../queries";
import { resetPasswordSchema, type ResetPasswordInput } from "../schemas";
import { AuthField } from "./auth-field";

/** Sets a new password with the token of a reset link. */
export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const resetPassword = useResetPasswordMutation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    // The token has no input of its own; it travels with the form's values.
    defaultValues: { token, password: "", confirmPassword: "" },
  });

  const onSubmit = (values: ResetPasswordInput) => {
    resetPassword.mutate(values, {
      onSuccess: () => {
        toast.success("Password updated. Sign in with your new password.");
        router.replace("/login");
      },
      onError: (error) =>
        toast.error(
          isApiError(error, "INVALID_TOKEN")
            ? "This reset link is invalid or has expired"
            : "Could not reset the password. Please try again."
        ),
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-2">
      <AuthField label="New password*" htmlFor="password" error={errors.password?.message}>
        <PasswordInput
          autoComplete="new-password"
          placeholder="at least 8 characters"
          maxLength={20}
          className={roundedInputClass}
          {...fieldA11y("password", errors.password?.message)}
          {...register("password")}
        />
      </AuthField>
      <AuthField
        label="Confirm password*"
        htmlFor="confirmPassword"
        error={errors.confirmPassword?.message}
      >
        <PasswordInput
          autoComplete="new-password"
          placeholder="repeat the password"
          maxLength={20}
          className={roundedInputClass}
          {...fieldA11y("confirmPassword", errors.confirmPassword?.message)}
          {...register("confirmPassword")}
        />
      </AuthField>

      <div className="mt-10 flex items-center justify-center">
        <GradientButton type="submit" loading={resetPassword.isPending}>
          Reset password
        </GradientButton>
      </div>
    </form>
  );
}
