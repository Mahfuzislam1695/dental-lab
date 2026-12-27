"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { fieldA11y, FormField } from "@/components/shared/form-field";
import { FormActions } from "@/components/shared/form-layout";
import { PasswordInput } from "@/components/shared/password-input";
import { roundedInputClass } from "@/components/shared/rounded-input";
import { SolidButton, solidButtonClass } from "@/components/shared/solid-button";
import { useCurrentUser } from "@/features/auth/session-context";
import { isApiError } from "@/lib/api-error";
import { cn } from "@/lib/utils";

import { useChangePasswordMutation } from "../queries";
import {
  changePasswordFormSchema,
  NEW_PASSWORD_MIN_LENGTH,
  type ChangePasswordInput,
} from "../schemas";

/** The rounded input of the sign-in screen, filled white because this page has no card behind it. */
const inputClass = cn(roundedInputClass, "bg-surface");

const NEW_PASSWORD_FIELDS = [
  { name: "newPassword", label: "New Password*" },
  { name: "conPassword", label: "Confirm Password*" },
] as const;

interface ChangePasswordFormProps {
  /**
   * True while the account still has the temporary password it was created
   * with: the form is then all the user can reach, so it offers no way back to
   * the profile.
   */
  temporary?: boolean;
}

/** "Password Reset": lets the signed-in user change their own password. */
export function ChangePasswordForm({ temporary = false }: ChangePasswordFormProps) {
  const { emailAddress } = useCurrentUser();
  const changePassword = useChangePasswordMutation();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: { currentPassword: "", newPassword: "", conPassword: "" },
  });

  const onSubmit = async (values: ChangePasswordInput) => {
    if (values.newPassword !== values.conPassword) {
      toast.error("Your New Password and Confirm Password is not Matched");
      reset();
      return;
    }
    // Awaited instead of using `mutate` callbacks: replacing a temporary password
    // unmounts this form before those callbacks would run.
    try {
      await changePassword.mutateAsync(values);
      toast.success("Successfully updated the Password");
    } catch (error) {
      toast.error(
        isApiError(error, "INVALID_CURRENT_PASSWORD")
          ? "Current password is not correct"
          : "invalid request"
      );
    }
    reset();
  };

  return (
    <div className="mt-4 max-w-xl rounded-2xl border border-rule bg-surface p-6 text-left shadow-paper max-sm:p-4">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Password Reset</h1>
        <p className="mt-1 text-sm text-label">
          {temporary
            ? "Replace the temporary password with one only you know."
            : "Enter your current password, then the new one twice."}
        </p>
        {/* Tells password managers which account these passwords belong to. */}
        <input
          type="text"
          name="username"
          autoComplete="username"
          value={emailAddress}
          readOnly
          hidden
        />
        <FormField
          label={temporary ? "Temporary Password*" : "Old Password*"}
          htmlFor="currentPassword"
          error={errors.currentPassword?.message}
        >
          <PasswordInput
            autoComplete="current-password"
            maxLength={20}
            className={inputClass}
            {...fieldA11y("currentPassword", errors.currentPassword?.message)}
            {...register("currentPassword")}
          />
        </FormField>
        {NEW_PASSWORD_FIELDS.map(({ name, label }) => (
          <FormField key={name} label={label} htmlFor={name} error={errors[name]?.message}>
            <PasswordInput
              autoComplete="new-password"
              maxLength={20}
              className={inputClass}
              {...fieldA11y(name, errors[name]?.message)}
              {...register(name)}
            />
          </FormField>
        ))}
        <p className="pt-2 text-left text-xs text-label">
          Use {NEW_PASSWORD_MIN_LENGTH} to 20 characters.
        </p>
        <FormActions className="md:w-full">
          <SolidButton type="submit" loading={changePassword.isPending}>
            Reset Password
          </SolidButton>
          {!temporary && (
            <Link href="/me" className={solidButtonClass("outline")}>
              Back to profile
            </Link>
          )}
        </FormActions>
      </form>
    </div>
  );
}
